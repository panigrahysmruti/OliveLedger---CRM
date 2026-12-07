"""Pytest fixtures providing isolated temporary JSON stores and FastAPI TestClient."""

from datetime import date
import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from app.api.routes import get_ai_assistant, get_store
from app.main import app
from app.models.schemas import AIAnalysis, Lead
from app.services.ai_assistant import GeminiLeadAssistant
from app.storage.json_store import JsonStore

SAMPLE_LEADS = [
    {
        "id": "L-101",
        "name": "Kabir Shah",
        "company": "BrightPath Consulting",
        "email": None,
        "phone": None,
        "status": "Qualified",
        "latest_note": "Wants a demo by Monday, 7 Dec. The decision-maker will join.",
        "last_contact": "2026-12-01",
        "next_follow_up": "2026-12-02",
    },
    {
        "id": "L-102",
        "name": "Mira Joshi",
        "company": "EchoWorks",
        "email": None,
        "phone": None,
        "status": "New",
        "latest_note": "Needs a studio for 4 sessions next week. Asked about availability.",
        "last_contact": "2026-12-04",
        "next_follow_up": None,
    },
    {
        "id": "L-103",
        "name": "Riya Shah",
        "company": "Northstar Media",
        "email": None,
        "phone": None,
        "status": "Contacted",
        "latest_note": "Exploring options for next quarter. Asked for a portfolio.",
        "last_contact": "2026-11-20",
        "next_follow_up": None,
    },
    {
        "id": "L-104",
        "name": "Aarav Mehta",
        "company": "PixelNest Studio",
        "email": "aarav@pixelnest.in",
        "phone": "+91 98765 43210",
        "status": "New",
        "latest_note": "Wants 20+ podcast episodes per month and asked for pricing. aarav@pixelnest.in | +91 98765 43210",
        "last_contact": "2026-12-03",
        "next_follow_up": "2026-12-05",
    },
    {
        "id": "L-105",
        "name": "Aarav Mehta",
        "company": "PixelNest Studio",
        "email": "aarav@pixelnest.in",
        "phone": "+91 98765 43210",
        "status": "New",
        "latest_note": "Submitted the form again. aarav@pixelnest.in | +91 98765 43210",
        "last_contact": "2026-12-04",
        "next_follow_up": None,
    },
]


@pytest.fixture()
def temp_store(tmp_path: Path) -> JsonStore:
    """Create an isolated JsonStore seeded with the 5 assignment sample leads."""
    leads_file = tmp_path / "leads.json"
    log_file = tmp_path / "activity_log.json"
    leads_file.write_text(json.dumps(SAMPLE_LEADS, indent=2), encoding="utf-8")
    log_file.write_text("[]", encoding="utf-8")
    return JsonStore(leads_path=leads_file, activity_log_path=log_file)


class StubSuccessAI(GeminiLeadAssistant):
    """Deterministic AI stub returning realistic structured responses for tests."""

    def __init__(self) -> None:
        super().__init__(api_key="test-stub-key")

    def analyze_lead(self, lead: Lead, reference_date: date) -> AIAnalysis:
        if lead.id == "L-103":
            return AIAnalysis(
                summary="Exploring studio options for next quarter and requested a portfolio.",
                buying_intent="Low",
                suggested_action="Send portfolio PDF and schedule a low-pressure check-in.",
                reasoning="Timeline is next quarter with exploratory intent.",
                status="success",
            )
        if lead.id in ("L-101", "L-102", "L-104"):
            return AIAnalysis(
                summary=f"{lead.name} has an active near-term requirement.",
                buying_intent="High",
                suggested_action="Reach out promptly with availability/pricing.",
                reasoning="Immediate timeline or explicit pricing/demo request.",
                status="success",
            )
        return AIAnalysis(
            summary="Repeat form submission from existing contact.",
            buying_intent="Medium",
            suggested_action="Verify with sales rep before outreach to avoid duplicate contact.",
            reasoning="Duplicate submission without new scope details.",
            status="success",
        )


@pytest.fixture()
def api_client(temp_store: JsonStore) -> TestClient:
    """FastAPI TestClient wired to isolated temp_store and StubSuccessAI."""
    app.dependency_overrides[get_store] = lambda: temp_store
    app.dependency_overrides[get_ai_assistant] = lambda: StubSuccessAI()
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
