"""Deterministic follow-up reminder and suggestion engine.

All date comparisons use the injected `reference_date` (default: 2026-12-04)
and never the system clock. Existing follow-up dates are never overwritten
automatically without explicit human approval.
"""

from datetime import date, timedelta

from app.models.schemas import AIAnalysis, FollowUpStatus, Lead


def parse_iso_date(value: str | None) -> tuple[date | None, bool]:
    """Safely parse an optional ISO date string (YYYY-MM-DD).

    Returns (parsed_date, is_invalid).
    - (None, False) means the date is missing / not set.
    - (None, True) means a non-empty value was present but malformed.
    """
    if value is None or not str(value).strip():
        return None, False
    try:
        return date.fromisoformat(str(value).strip()), False
    except ValueError:
        return None, True


def _infer_urgency_bucket(lead: Lead, ai_analysis: AIAnalysis | None) -> str:
    """Determine urgency bucket ('high', 'medium', 'low') for follow-up date suggestions."""
    if ai_analysis and ai_analysis.buying_intent in ("High", "Medium", "Low"):
        return ai_analysis.buying_intent.lower()

    note = (lead.latest_note or "").lower()
    if any(kw in note for kw in ("next week", "monday", "urgent", "asap", "demo", "pricing", "submitted the form again")):
        return "high"
    if any(kw in note for kw in ("next quarter", "exploring", "later", "future")):
        return "low"
    return "medium"


def evaluate_follow_up(
    lead: Lead,
    reference_date: date,
    ai_analysis: AIAnalysis | None = None,
) -> FollowUpStatus:
    """Evaluate a lead's follow-up state against `reference_date` and suggest next steps."""
    parsed_date, is_invalid = parse_iso_date(lead.next_follow_up)

    if is_invalid:
        suggested = reference_date + timedelta(days=1)
        return FollowUpStatus(
            state="invalid_date",
            current_follow_up=lead.next_follow_up,
            suggested_date=suggested.isoformat(),
            suggested_action="Verify and set a valid follow-up date",
            reason=f"Invalid follow-up date format '{lead.next_follow_up}'. Needs manual review.",
        )

    if parsed_date is None:
        bucket = _infer_urgency_bucket(lead, ai_analysis)
        if bucket == "high":
            suggested = reference_date + timedelta(days=1)
            action = "Schedule immediate outreach / confirm availability"
            reason = "No follow-up set; high urgency/intent warrants next-day follow-up."
        elif bucket == "low":
            suggested = reference_date + timedelta(days=14)
            action = "Send requested info and schedule a low-urgency check-in"
            reason = "No follow-up set; low-urgency / future timeline suggests a 2-week check-in."
        else:
            suggested = reference_date + timedelta(days=3)
            action = "Follow up to qualify timeline and requirements"
            reason = "No follow-up set; standard 3-day follow-up recommended."

        return FollowUpStatus(
            state="not_set",
            current_follow_up=None,
            suggested_date=suggested.isoformat(),
            suggested_action=action,
            reason=reason,
        )

    delta_days = (parsed_date - reference_date).days
    if delta_days < 0:
        days_overdue = abs(delta_days)
        return FollowUpStatus(
            state="overdue",
            current_follow_up=parsed_date.isoformat(),
            days_overdue=days_overdue,
            suggested_date=reference_date.isoformat(),
            suggested_action="Follow up immediately (overdue)",
            reason=f"Follow-up was due on {parsed_date.isoformat()} ({days_overdue} day(s) overdue).",
        )

    if delta_days == 0:
        return FollowUpStatus(
            state="due_today",
            current_follow_up=parsed_date.isoformat(),
            days_until_due=0,
            reason=f"Follow-up is scheduled for today ({parsed_date.isoformat()}).",
        )

    return FollowUpStatus(
        state="upcoming",
        current_follow_up=parsed_date.isoformat(),
        days_until_due=delta_days,
        reason=f"Follow-up scheduled for {parsed_date.isoformat()} (in {delta_days} day(s)).",
    )


def apply_approved_follow_up(
    lead: Lead,
    approved_date: date,
    overwrite: bool = False,
) -> Lead:
    """Apply a human-approved follow-up date without silently overwriting existing dates.

    Raises ValueError if `lead.next_follow_up` already has a valid date and `overwrite` is False.
    """
    existing_date, is_invalid = parse_iso_date(lead.next_follow_up)
    if existing_date is not None and not is_invalid and not overwrite:
        raise ValueError(
            f"Lead {lead.id} already has a follow-up date ({existing_date.isoformat()}). "
            "Explicit overwrite approval is required."
        )

    return lead.model_copy(update={"next_follow_up": approved_date.isoformat()})
