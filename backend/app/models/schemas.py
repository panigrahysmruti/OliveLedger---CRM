"""Pydantic data models for leads, CRM check results, approvals, and activity logs."""

from datetime import date
from typing import Literal, Optional
from pydantic import BaseModel, Field

LeadStatus = Literal["New", "Contacted", "Qualified", "Closed"]
PriorityLevel = Literal["High", "Medium", "Low"]
BuyingIntentLevel = Literal["High", "Medium", "Low"]
FollowUpState = Literal["overdue", "due_today", "upcoming", "not_set", "invalid_date"]
AIStatus = Literal["success", "unavailable", "rate_limited", "error"]


class Lead(BaseModel):
    """Represents a single CRM lead record stored in JSON.

    Date fields are stored as optional ISO strings so that missing or malformed
    dates in raw JSON do not crash the entire CRM pipeline and can be flagged.
    """

    id: str
    name: str
    company: str
    email: Optional[str] = None
    phone: Optional[str] = None
    status: LeadStatus = "New"
    latest_note: str = ""
    last_contact: Optional[str] = None
    next_follow_up: Optional[str] = None
    duplicate_acknowledged: bool = False


class LeadCreate(BaseModel):
    """Payload for adding a new lead to the JSON store."""

    name: str = Field(..., min_length=1)
    company: str = Field(..., min_length=1)
    email: Optional[str] = None
    phone: Optional[str] = None
    status: LeadStatus = "New"
    latest_note: str = ""
    last_contact: Optional[str] = None
    next_follow_up: Optional[str] = None


class AIAnalysis(BaseModel):
    """Structured output from the Gemini AI lead assistant (or error fallback)."""

    summary: Optional[str] = None
    buying_intent: Optional[BuyingIntentLevel] = None
    suggested_action: Optional[str] = None
    reasoning: Optional[str] = None
    status: AIStatus = "unavailable"
    error_message: Optional[str] = None


class DuplicateFlag(BaseModel):
    """Duplicate detection result for a lead (non-destructive; never auto-deletes)."""

    is_duplicate: bool = False
    matched_lead_ids: list[str] = Field(default_factory=list)
    match_reasons: list[str] = Field(default_factory=list)
    acknowledged: bool = False


class FollowUpStatus(BaseModel):
    """Follow-up evaluation relative to the injectable reference date."""

    state: FollowUpState
    current_follow_up: Optional[str] = None
    days_overdue: Optional[int] = None
    days_until_due: Optional[int] = None
    suggested_date: Optional[str] = None
    suggested_action: Optional[str] = None
    reason: str


class LeadCheckResult(BaseModel):
    """Combined deterministic + AI assessment for a single lead."""

    lead: Lead
    priority: PriorityLevel
    priority_reason: str
    duplicate_flag: DuplicateFlag
    follow_up_status: FollowUpStatus
    ai_analysis: AIAnalysis


class CRMCheckSummary(BaseModel):
    """Aggregate metrics for the CRM dashboard."""

    reference_date: str
    total_leads: int
    high_priority_count: int
    medium_priority_count: int
    low_priority_count: int
    overdue_count: int
    missing_followup_count: int
    invalid_date_count: int
    duplicate_leads_count: int
    ai_success_count: int
    ai_failure_count: int
    ai_global_warning: Optional[str] = None


class CRMRunResponse(BaseModel):
    """Response returned by POST /api/crm/run-checks."""

    summary: CRMCheckSummary
    results: list[LeadCheckResult]


class ApproveFollowUpRequest(BaseModel):
    """Human-in-the-loop approval to set or update a lead's next_follow_up date."""

    approved_date: date
    overwrite: bool = False
    note: Optional[str] = None


class AcknowledgeDuplicateRequest(BaseModel):
    """Human-in-the-loop acknowledgement of a flagged duplicate without merging/deleting."""

    note: Optional[str] = None


class ActivityLogEntry(BaseModel):
    """Audit log entry persisted in activity_log.json."""

    id: str
    timestamp: str
    reference_date: str
    action_type: str
    lead_id: Optional[str] = None
    details: str
