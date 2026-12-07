"""Deterministic lead priority scoring combining AI buying intent and urgency rules."""

from datetime import date

from app.models.schemas import (
    AIAnalysis,
    DuplicateFlag,
    FollowUpStatus,
    Lead,
    PriorityLevel,
)
from app.services.followup_checker import parse_iso_date

HIGH_URGENCY_KEYWORDS = ("demo", "monday", "next week", "pricing", "decision-maker", "urgent", "asap")
LOW_URGENCY_KEYWORDS = ("next quarter", "exploring", "portfolio", "later", "future")


def calculate_priority(
    lead: Lead,
    follow_up_status: FollowUpStatus,
    duplicate_flag: DuplicateFlag,
    ai_analysis: AIAnalysis,
    reference_date: date,
) -> tuple[PriorityLevel, str]:
    """Assign High, Medium, or Low priority with a concise, explainable reason.

    Uses AI buying intent when available, and deterministic urgency rules
    (overdue follow-ups, near-term deadlines, repeat submissions, stale contact)
    as primary or fallback signals.
    """
    note_lower = (lead.latest_note or "").lower()
    reasons: list[str] = []

    has_high_kw = any(kw in note_lower for kw in HIGH_URGENCY_KEYWORDS)
    has_low_kw = any(kw in note_lower for kw in LOW_URGENCY_KEYWORDS)
    is_overdue = follow_up_status.state == "overdue"
    is_due_today = follow_up_status.state == "due_today"

    last_contact_date, last_contact_invalid = parse_iso_date(lead.last_contact)
    days_since_contact = (
        (reference_date - last_contact_date).days
        if last_contact_date and not last_contact_invalid
        else None
    )

    ai_intent = ai_analysis.buying_intent if ai_analysis.status == "success" else None

    # 1. High Priority Rules
    if is_overdue:
        reasons.append(f"Overdue follow-up ({follow_up_status.days_overdue}d)")
    if ai_intent == "High":
        reasons.append("High AI buying intent")
    elif ai_intent is None and has_high_kw:
        reasons.append("High-urgency keywords in note")

    if is_overdue or ai_intent == "High" or (lead.status == "Qualified" and has_high_kw):
        if lead.status == "Qualified":
            reasons.append("Qualified stage")
        if is_due_today:
            reasons.append("Follow-up due today")
        return "High", "; ".join(dict.fromkeys(reasons)) or "Urgent buying signals detected."

    if ai_intent is None and has_high_kw and not duplicate_flag.is_duplicate:
        return "High", "; ".join(dict.fromkeys(reasons))

    # 2. Low Priority Rules
    if ai_intent == "Low" and not is_due_today and not duplicate_flag.is_duplicate:
        reasons.append("Low AI buying intent / future timeline")
        if days_since_contact is not None and days_since_contact >= 10:
            reasons.append(f"Last contacted {days_since_contact}d ago")
        return "Low", "; ".join(reasons)

    if ai_intent is None and has_low_kw and not is_due_today:
        reasons.append("Future/exploratory timeline in note")
        if days_since_contact is not None and days_since_contact >= 10:
            reasons.append(f"Last contacted {days_since_contact}d ago")
        return "Low", "; ".join(reasons)

    # 3. Medium Priority (default for active/unclassified/duplicate triage leads)
    if duplicate_flag.is_duplicate:
        reasons.append("Possible duplicate submission requiring review")
    if ai_intent == "Medium":
        reasons.append("Medium AI buying intent")
    if follow_up_status.state == "not_set":
        reasons.append("No follow-up date scheduled")
    elif is_due_today:
        reasons.append("Follow-up due today")

    if not reasons:
        reasons.append("Standard active lead")

    return "Medium", "; ".join(dict.fromkeys(reasons))
