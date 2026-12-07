"""FastAPI route definitions for the CRM workflow assistant."""

from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.config import (
    get_ai_provider,
    get_gemini_api_key,
    get_groq_api_key,
    get_reference_date,
)
from app.models.schemas import (
    AcknowledgeDuplicateRequest,
    ActivityLogEntry,
    ApproveFollowUpRequest,
    CRMRunResponse,
    Lead,
    LeadCreate,
)
from app.services.activity_logger import ActivityLogger
from app.services.ai_assistant import GeminiLeadAssistant
from app.services.crm_runner import CRMOrchestrator
from app.services.followup_checker import apply_approved_follow_up
from app.storage.json_store import JsonStore

router = APIRouter(prefix="/api", tags=["CRM"])


# Dependency providers (overridable in FastAPI tests)
def get_store() -> JsonStore:
    return JsonStore()


def get_ai_assistant() -> GeminiLeadAssistant:
    return GeminiLeadAssistant()


def get_activity_logger(store: JsonStore = Depends(get_store)) -> ActivityLogger:
    return ActivityLogger(store)


def get_orchestrator(
    store: JsonStore = Depends(get_store),
    ai_assistant: GeminiLeadAssistant = Depends(get_ai_assistant),
    activity_logger: ActivityLogger = Depends(get_activity_logger),
) -> CRMOrchestrator:
    return CRMOrchestrator(store=store, ai_assistant=ai_assistant, activity_logger=activity_logger)


@router.get("/health")
def health_check(reference_date: date | None = Query(default=None)) -> dict:
    """Return backend health, active reference date, and AI provider configuration status."""
    ref_date = get_reference_date(reference_date)
    provider = get_ai_provider()
    api_key = get_groq_api_key() if provider == "groq" else get_gemini_api_key()
    ai_configured = bool(api_key)
    return {
        "status": "ok",
        "reference_date": ref_date.isoformat(),
        "ai_provider": provider,
        "ai_configured": ai_configured,
        "gemini_configured": ai_configured,
    }


@router.get("/leads", response_model=list[Lead])
def list_leads(store: JsonStore = Depends(get_store)) -> list[Lead]:
    """Return all leads from the JSON data store."""
    return store.load_leads()


@router.post("/leads", response_model=Lead, status_code=status.HTTP_201_CREATED)
def create_lead(
    payload: LeadCreate,
    reference_date: date | None = Query(default=None),
    store: JsonStore = Depends(get_store),
    activity_logger: ActivityLogger = Depends(get_activity_logger),
) -> Lead:
    """Create a new lead record in the JSON store."""
    ref_date = get_reference_date(reference_date)
    existing = store.load_leads()
    next_num = 101 + len(existing)
    existing_ids = {lead.id for lead in existing}
    while f"L-{next_num}" in existing_ids:
        next_num += 1

    new_lead = Lead(
        id=f"L-{next_num}",
        name=payload.name,
        company=payload.company,
        email=payload.email,
        phone=payload.phone,
        status=payload.status,
        latest_note=payload.latest_note,
        last_contact=payload.last_contact or ref_date.isoformat(),
        next_follow_up=payload.next_follow_up,
    )
    saved = store.add_lead(new_lead)
    activity_logger.log(
        action_type="LEAD_CREATED",
        lead_id=saved.id,
        reference_date=ref_date,
        details=f"Added lead {saved.name} ({saved.company}).",
    )
    return saved


@router.post("/crm/run-checks", response_model=CRMRunResponse)
def run_crm_checks(
    reference_date: date | None = Query(default=None, description="Optional YYYY-MM-DD override"),
    orchestrator: CRMOrchestrator = Depends(get_orchestrator),
) -> CRMRunResponse:
    """Run all deterministic CRM checks + Gemini AI note analysis."""
    return orchestrator.run_checks(reference_date=reference_date)


@router.post("/leads/{lead_id}/approve-followup", response_model=Lead)
def approve_followup(
    lead_id: str,
    payload: ApproveFollowUpRequest,
    reference_date: date | None = Query(default=None),
    store: JsonStore = Depends(get_store),
    activity_logger: ActivityLogger = Depends(get_activity_logger),
) -> Lead:
    """Human-in-the-loop approval to set or overwrite a lead's next_follow_up date."""
    ref_date = get_reference_date(reference_date)
    lead = store.get_lead(lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail=f"Lead '{lead_id}' not found.")

    previous_date = lead.next_follow_up
    try:
        updated = apply_approved_follow_up(
            lead=lead,
            approved_date=payload.approved_date,
            overwrite=payload.overwrite,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    saved = store.update_lead(updated)
    activity_logger.log(
        action_type="FOLLOWUP_APPROVED",
        lead_id=lead_id,
        reference_date=ref_date,
        details=(
            f"Approved next follow-up date {payload.approved_date.isoformat()} "
            f"(previous: {previous_date or 'Not set'})."
        ),
    )
    return saved


@router.post("/leads/{lead_id}/acknowledge-duplicate", response_model=Lead)
def acknowledge_duplicate(
    lead_id: str,
    payload: AcknowledgeDuplicateRequest,
    reference_date: date | None = Query(default=None),
    store: JsonStore = Depends(get_store),
    activity_logger: ActivityLogger = Depends(get_activity_logger),
) -> Lead:
    """Mark a duplicate flag as reviewed by a human without deleting or merging."""
    ref_date = get_reference_date(reference_date)
    lead = store.get_lead(lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail=f"Lead '{lead_id}' not found.")

    updated = lead.model_copy(update={"duplicate_acknowledged": True})
    saved = store.update_lead(updated)
    activity_logger.log(
        action_type="DUPLICATE_ACKNOWLEDGED",
        lead_id=lead_id,
        reference_date=ref_date,
        details=payload.note or f"Duplicate warning acknowledged for {lead.name} ({lead.id}); both records preserved.",
    )
    return saved


@router.get("/activity-log", response_model=list[ActivityLogEntry])
def get_activity_log(
    activity_logger: ActivityLogger = Depends(get_activity_logger),
) -> list[ActivityLogEntry]:
    """Return all recorded CRM activity log entries."""
    return activity_logger.list_entries()
