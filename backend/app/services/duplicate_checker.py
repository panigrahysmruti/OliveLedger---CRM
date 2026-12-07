"""Deterministic duplicate lead detection using normalized email and phone numbers.

Important rule: This module only flags and explains potential duplicates.
It NEVER automatically merges or deletes any CRM records.
"""

from collections import defaultdict
import re

from app.models.schemas import DuplicateFlag, Lead

EMAIL_PATTERN = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
PHONE_PATTERN = re.compile(r"(?:\+?\d[\d\s\-()]{7,}\d)")


def normalize_email(email: str | None) -> str | None:
    """Trim whitespace and lowercase email for case-insensitive comparison."""
    if not email:
        return None
    cleaned = email.strip().lower()
    return cleaned if "@" in cleaned else None


def normalize_phone(phone: str | None) -> str | None:
    """Strip formatting characters from phone numbers while preserving leading '+'.

    Example: '+91 98765 43210' -> '+919876543210'
    """
    if not phone:
        return None
    raw = phone.strip()
    has_plus = raw.startswith("+")
    digits = re.sub(r"\D", "", raw)
    if len(digits) < 7:
        return None
    return f"+{digits}" if has_plus else digits


def _extract_contacts(lead: Lead) -> tuple[str | None, str | None]:
    """Return (normalized_email, normalized_phone), falling back to latest_note extraction."""
    email = normalize_email(lead.email)
    if not email and lead.latest_note:
        match = EMAIL_PATTERN.search(lead.latest_note)
        if match:
            email = normalize_email(match.group(0))

    phone = normalize_phone(lead.phone)
    if not phone and lead.latest_note:
        match = PHONE_PATTERN.search(lead.latest_note)
        if match:
            phone = normalize_phone(match.group(0))

    return email, phone


def detect_duplicates(leads: list[Lead]) -> dict[str, DuplicateFlag]:
    """Identify potential duplicate leads by normalized email or phone number.

    Returns a mapping of lead_id -> DuplicateFlag.
    """
    email_groups: dict[str, list[str]] = defaultdict(list)
    phone_groups: dict[str, list[str]] = defaultdict(list)
    extracted: dict[str, tuple[str | None, str | None]] = {}

    for lead in leads:
        norm_email, norm_phone = _extract_contacts(lead)
        extracted[lead.id] = (norm_email, norm_phone)
        if norm_email:
            email_groups[norm_email].append(lead.id)
        if norm_phone:
            phone_groups[norm_phone].append(lead.id)

    flags: dict[str, DuplicateFlag] = {}
    for lead in leads:
        norm_email, norm_phone = extracted[lead.id]
        matched_ids: set[str] = set()
        reasons: list[str] = []

        if norm_email and len(email_groups[norm_email]) > 1:
            others = [lid for lid in email_groups[norm_email] if lid != lead.id]
            matched_ids.update(others)
            reasons.append(f"Matching email ({norm_email}) with {', '.join(others)}")

        if norm_phone and len(phone_groups[norm_phone]) > 1:
            others = [lid for lid in phone_groups[norm_phone] if lid != lead.id]
            matched_ids.update(others)
            reasons.append(f"Matching phone ({norm_phone}) with {', '.join(others)}")

        flags[lead.id] = DuplicateFlag(
            is_duplicate=bool(matched_ids),
            matched_lead_ids=sorted(matched_ids),
            match_reasons=reasons,
            acknowledged=lead.duplicate_acknowledged,
        )

    return flags
