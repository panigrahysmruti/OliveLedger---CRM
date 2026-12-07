"""Automated test suite covering all required CRM workflow scenarios and guardrails."""

from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.api.routes import get_ai_assistant, get_store
from app.main import app
from app.models.schemas import AIAnalysis, Lead
from app.services.ai_assistant import GeminiLeadAssistant
from app.services.duplicate_checker import detect_duplicates, normalize_email, normalize_phone
from app.services.followup_checker import evaluate_follow_up
from app.storage.json_store import JsonStore

REF_DATE = date(2026, 12, 4)


def test_1_duplicate_detection_l104_l105_without_deletion(
    api_client: TestClient, temp_store: JsonStore
) -> None:
    """Scenario 1: L-104 and L-105 are flagged as duplicates without deleting or merging."""
    # Verify normalization helpers directly
    assert normalize_email("  AARAV@PixelNest.in ") == "aarav@pixelnest.in"
    assert normalize_phone("+91 98765 43210") == "+919876543210"

    res = api_client.post("/api/crm/run-checks?reference_date=2026-12-04")
    assert res.status_code == 200
    body = res.json()

    assert body["summary"]["duplicate_leads_count"] == 2
    by_id = {item["lead"]["id"]: item for item in body["results"]}

    assert by_id["L-104"]["duplicate_flag"]["is_duplicate"] is True
    assert by_id["L-104"]["duplicate_flag"]["matched_lead_ids"] == ["L-105"]
    assert any("aarav@pixelnest.in" in r for r in by_id["L-104"]["duplicate_flag"]["match_reasons"])

    assert by_id["L-105"]["duplicate_flag"]["is_duplicate"] is True
    assert by_id["L-105"]["duplicate_flag"]["matched_lead_ids"] == ["L-104"]

    # Neither record is deleted or merged, even after human acknowledgement
    ack = api_client.post("/api/leads/L-105/acknowledge-duplicate", json={})
    assert ack.status_code == 200
    assert len(temp_store.load_leads()) == 5


def test_2_overdue_followup_l101(api_client: TestClient) -> None:
    """Scenario 2: L-101 (due 2026-12-02) is flagged overdue by 2 days as of 2026-12-04."""
    res = api_client.post("/api/crm/run-checks?reference_date=2026-12-04")
    assert res.status_code == 200
    by_id = {item["lead"]["id"]: item for item in res.json()["results"]}

    l101 = by_id["L-101"]
    assert l101["priority"] == "High"
    assert l101["follow_up_status"]["state"] == "overdue"
    assert l101["follow_up_status"]["days_overdue"] == 2
    assert l101["follow_up_status"]["current_follow_up"] == "2026-12-02"


def test_3_missing_followup_dates_and_safe_approval(
    api_client: TestClient, temp_store: JsonStore
) -> None:
    """Scenario 3: L-102 and L-103 have no follow-up date; suggestions require approval and existing dates are protected."""
    res = api_client.post("/api/crm/run-checks?reference_date=2026-12-04")
    assert res.status_code == 200
    by_id = {item["lead"]["id"]: item for item in res.json()["results"]}

    assert by_id["L-102"]["follow_up_status"]["state"] == "not_set"
    assert by_id["L-102"]["follow_up_status"]["suggested_date"] == "2026-12-05"

    assert by_id["L-103"]["follow_up_status"]["state"] == "not_set"
    assert by_id["L-103"]["follow_up_status"]["suggested_date"] == "2026-12-18"

    # Approve suggested date for L-102 (currently None) -> succeeds
    approve_res = api_client.post(
        "/api/leads/L-102/approve-followup?reference_date=2026-12-04",
        json={"approved_date": "2026-12-05", "overwrite": False},
    )
    assert approve_res.status_code == 200
    assert temp_store.get_lead("L-102").next_follow_up == "2026-12-05"

    # Attempt to overwrite L-101's existing date (2026-12-02) without overwrite=True -> 409 Conflict
    conflict_res = api_client.post(
        "/api/leads/L-101/approve-followup?reference_date=2026-12-04",
        json={"approved_date": "2026-12-06", "overwrite": False},
    )
    assert conflict_res.status_code == 409
    assert temp_store.get_lead("L-101").next_follow_up == "2026-12-02"

    # Explicit overwrite=True succeeds
    overwrite_res = api_client.post(
        "/api/leads/L-101/approve-followup?reference_date=2026-12-04",
        json={"approved_date": "2026-12-04", "overwrite": True},
    )
    assert overwrite_res.status_code == 200
    assert temp_store.get_lead("L-101").next_follow_up == "2026-12-04"


def test_4_future_low_urgency_lead_l103(api_client: TestClient) -> None:
    """Scenario 4: L-103 (exploring next quarter) is classified Low priority with +14d check-in."""
    res = api_client.post("/api/crm/run-checks?reference_date=2026-12-04")
    assert res.status_code == 200
    by_id = {item["lead"]["id"]: item for item in res.json()["results"]}

    l103 = by_id["L-103"]
    assert l103["priority"] == "Low"
    assert "Low" in l103["priority_reason"] or "14d" in l103["priority_reason"]
    assert l103["follow_up_status"]["suggested_date"] == "2026-12-18"


def test_5_gemini_rate_limit_and_unavailable_keeps_crm_working(temp_store: JsonStore) -> None:
    """Scenario 5: Gemini 429 rate-limit / unavailable does not stop deterministic CRM checks or logging."""

    class RateLimitedAI(GeminiLeadAssistant):
        def __init__(self) -> None:
            super().__init__(api_key="fake-key")

        def analyze_lead(self, lead: Lead, reference_date: date) -> AIAnalysis:
            return AIAnalysis(
                status="rate_limited",
                error_message="Gemini API rate limit reached (429).",
            )

    app.dependency_overrides[get_store] = lambda: temp_store
    app.dependency_overrides[get_ai_assistant] = lambda: RateLimitedAI()
    try:
        with TestClient(app) as client:
            res = client.post("/api/crm/run-checks?reference_date=2026-12-04")
            assert res.status_code == 200
            data = res.json()

            # Deterministic checks still succeeded
            assert data["summary"]["total_leads"] == 5
            assert data["summary"]["overdue_count"] == 1
            assert data["summary"]["duplicate_leads_count"] == 2
            assert data["summary"]["ai_failure_count"] == 5
            assert "429" in data["summary"]["ai_global_warning"]

            # Activity logs recorded both CRM_CHECK_RUN and AI_WARNING
            logs = client.get("/api/activity-log").json()
            action_types = [entry["action_type"] for entry in logs]
            assert "CRM_CHECK_RUN" in action_types
            assert "AI_WARNING" in action_types
    finally:
        app.dependency_overrides.clear()


def test_6_invalid_ai_json_and_missing_key_handled_safely() -> None:
    """Verify invalid JSON from Gemini and missing API keys are handled gracefully."""
    sample_lead = Lead(
        id="L-999",
        name="Test User",
        company="Test Co",
        latest_note="Interested in pricing.",
    )

    # Missing API key
    no_key_ai = GeminiLeadAssistant(api_key="")
    res_missing = no_key_ai.analyze_lead(sample_lead, REF_DATE)
    assert res_missing.status == "unavailable"
    assert res_missing.error_message

    # Invalid JSON returned by Gemini SDK
    with patch("app.services.ai_assistant.genai.Client") as mock_client_cls:
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = SimpleNamespace(text="{bad json")
        mock_client_cls.return_value = mock_client

        ai = GeminiLeadAssistant(api_key="real-looking-key")
        res_bad_json = ai.analyze_lead(sample_lead, REF_DATE)
        assert res_bad_json.status == "error"
        assert "Invalid structured JSON" in (res_bad_json.error_message or "")


def test_7_invalid_date_handling_and_note_contact_extraction() -> None:
    """Verify malformed follow-up dates and note-embedded contacts are handled safely."""
    bad_date_lead = Lead(
        id="L-200",
        name="Malformed Date",
        company="EdgeCase LLC",
        latest_note="Contact me at edge@case.io",
        next_follow_up="2026-99-99",
    )
    fu = evaluate_follow_up(bad_date_lead, REF_DATE)
    assert fu.state == "invalid_date"
    assert fu.suggested_date == "2026-12-05"

    dup_lead = Lead(
        id="L-201",
        name="Malformed Date 2",
        company="EdgeCase LLC",
        email="EDGE@case.io",
        latest_note="Second entry",
    )
    flags = detect_duplicates([bad_date_lead, dup_lead])
    assert flags["L-200"].is_duplicate is True
    assert flags["L-201"].matched_lead_ids == ["L-200"]
