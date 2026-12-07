"""CRM orchestration service coordinating deterministic rules, AI analysis, and logging."""

from datetime import date

from app.config import get_reference_date
from app.models.schemas import (
    CRMCheckSummary,
    CRMRunResponse,
    LeadCheckResult,
)
from app.services.activity_logger import ActivityLogger
from app.services.ai_assistant import GeminiLeadAssistant
from app.services.duplicate_checker import detect_duplicates
from app.services.followup_checker import evaluate_follow_up
from app.services.priority_scorer import calculate_priority
from app.storage.json_store import JsonStore


class CRMOrchestrator:
    """Runs all CRM checks and persists an audit trail without mutating lead records."""

    def __init__(
        self,
        store: JsonStore,
        ai_assistant: GeminiLeadAssistant,
        activity_logger: ActivityLogger,
    ) -> None:
        self.store = store
        self.ai_assistant = ai_assistant
        self.activity_logger = activity_logger

    def run_checks(self, reference_date: date | None = None) -> CRMRunResponse:
        """Execute duplicate, AI, follow-up, and priority checks for all leads."""
        ref_date = get_reference_date(reference_date)
        leads = self.store.load_leads()

        # Step 1: Deterministic duplicate check across all leads
        duplicate_flags = detect_duplicates(leads)

        results: list[LeadCheckResult] = []
        ai_success_count = 0
        ai_failure_count = 0
        first_ai_error: str | None = None

        for lead in leads:
            # Step 2: AI analysis (isolated; failures never stop deterministic checks)
            ai_analysis = self.ai_assistant.analyze_lead(lead, ref_date)
            if ai_analysis.status == "success":
                ai_success_count += 1
            else:
                ai_failure_count += 1
                if first_ai_error is None and ai_analysis.error_message:
                    first_ai_error = ai_analysis.error_message

            # Step 3: Deterministic follow-up evaluation
            follow_up_status = evaluate_follow_up(lead, ref_date, ai_analysis=ai_analysis)

            # Step 4: Priority scoring (AI intent + deterministic urgency)
            dup_flag = duplicate_flags[lead.id]
            priority, priority_reason = calculate_priority(
                lead=lead,
                follow_up_status=follow_up_status,
                duplicate_flag=dup_flag,
                ai_analysis=ai_analysis,
                reference_date=ref_date,
            )

            results.append(
                LeadCheckResult(
                    lead=lead,
                    priority=priority,
                    priority_reason=priority_reason,
                    duplicate_flag=dup_flag,
                    follow_up_status=follow_up_status,
                    ai_analysis=ai_analysis,
                )
            )

        # Sort results so High priority & overdue items surface first
        priority_rank = {"High": 0, "Medium": 1, "Low": 2}
        results.sort(key=lambda r: (priority_rank[r.priority], r.lead.id))

        summary = CRMCheckSummary(
            reference_date=ref_date.isoformat(),
            total_leads=len(results),
            high_priority_count=sum(1 for r in results if r.priority == "High"),
            medium_priority_count=sum(1 for r in results if r.priority == "Medium"),
            low_priority_count=sum(1 for r in results if r.priority == "Low"),
            overdue_count=sum(1 for r in results if r.follow_up_status.state == "overdue"),
            missing_followup_count=sum(1 for r in results if r.follow_up_status.state == "not_set"),
            invalid_date_count=sum(1 for r in results if r.follow_up_status.state == "invalid_date"),
            duplicate_leads_count=sum(1 for r in results if r.duplicate_flag.is_duplicate),
            ai_success_count=ai_success_count,
            ai_failure_count=ai_failure_count,
            ai_global_warning=first_ai_error if ai_failure_count > 0 else None,
        )

        self.activity_logger.log(
            action_type="CRM_CHECK_RUN",
            reference_date=ref_date,
            details=(
                f"Checked {summary.total_leads} leads: "
                f"{summary.high_priority_count} High, {summary.overdue_count} overdue, "
                f"{summary.missing_followup_count} missing follow-up, "
                f"{summary.duplicate_leads_count} duplicate-flagged. "
                f"AI succeeded: {ai_success_count}/{summary.total_leads}."
            ),
        )

        if ai_failure_count > 0 and first_ai_error:
            self.activity_logger.log(
                action_type="AI_WARNING",
                reference_date=ref_date,
                details=f"AI unavailable/failed for {ai_failure_count} lead(s): {first_ai_error}",
            )

        return CRMRunResponse(summary=summary, results=results)
