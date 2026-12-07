# OliveLedger — CRM Workflow Automation with AI

An AI-powered CRM assistant built with **React + Vite + Tailwind CSS** and **Python FastAPI**, using a local **JSON** store and the **Groq API** (with optional Google Gemini support).

Designed around a clear separation of responsibilities:
- **Deterministic Python rules** handle exact logic: normalized email/phone duplicate detection, follow-up date math anchored to an injectable reference date (**December 4, 2026**), and priority scoring.
- **Groq AI (`openai/gpt-oss-20b`)** handles unstructured free-text lead notes (1–2 line summary, buying intent, suggested next action, and reasoning) with strict JSON validation and prompt-injection fencing.
- **Human-in-the-loop approvals** ensure no duplicate records are ever deleted or merged automatically, and no existing follow-up date is overwritten without explicit user confirmation.

---

## Project Architecture

```text
CRM/
├── .env.example                 # Environment variable template (no real API keys)
├── .gitignore                   # Ignores .env, .venv, node_modules, dist
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── data/
│   │   ├── leads.json           # Sample CRM leads (L-101 to L-105)
│   │   └── activity_log.json    # Persisted audit trail of runs & approvals
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS
│   │   ├── config.py            # Injectable REFERENCE_DATE & env loaders
│   │   ├── api/routes.py        # REST endpoints
│   │   ├── models/schemas.py    # Pydantic data models
│   │   ├── storage/json_store.py# Thread-safe atomic JSON persistence
│   │   └── services/
│   │       ├── duplicate_checker.py  # Normalized email/phone matching
│   │       ├── followup_checker.py   # Overdue detection & date suggestions
│   │       ├── priority_scorer.py    # High/Medium/Low scoring + rationale
│   │       ├── ai_assistant.py       # Groq/Gemini AI client + error isolation
│   │       ├── activity_logger.py    # Audit log service
│   │       └── crm_runner.py         # Orchestrates "Run CRM checks"
│   └── tests/
│       ├── conftest.py
│       └── test_crm_rules.py    # 7 automated test scenarios
└── frontend/
    ├── package.json
    ├── vite.config.js           # Proxies /api -> http://127.0.0.1:8000
    └── src/
        ├── App.jsx
        ├── api/client.js
        └── components/
            ├── Sidebar.jsx
            ├── OverviewCards.jsx
            ├── LeadList.jsx
            ├── ActivityLogPanel.jsx
            ├── AddLeadModal.jsx
            └── Icons.jsx
```

---

## Environment Variables

Copy `.env.example` to `.env` at the repository root and add your Groq API key:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b

# Optional Gemini fallback
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

REFERENCE_DATE=2026-12-04
```

- `AI_PROVIDER`: `"groq"` (default) or `"gemini"`.
- `GROQ_API_KEY`: Obtained from [Groq Console](https://console.groq.com). Never commit `.env` to version control.
- `GROQ_MODEL`: Defaults to `openai/gpt-oss-20b`.
- `GEMINI_API_KEY` / `GEMINI_MODEL`: Optional alternative provider if `AI_PROVIDER=gemini`.
- `REFERENCE_DATE`: Business reference date (`YYYY-MM-DD`). Defaults to `2026-12-04` (never uses the system clock).

---

## Installation & Running Locally

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at `http://127.0.0.1:8000` (interactive docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend (React + Vite + Tailwind CSS)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser and click **Run CRM Checks**.

---

## Backend API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns service health, active `reference_date`, `ai_provider`, and `ai_configured` boolean. |
| `GET` | `/api/leads` | Lists all leads from `backend/data/leads.json`. |
| `POST` | `/api/leads` | Adds a new lead record and logs `LEAD_CREATED`. |
| `POST` | `/api/crm/run-checks` | Runs duplicate checks, follow-up evaluation, Groq AI analysis, and priority scoring; logs `CRM_CHECK_RUN` (and `AI_WARNING` if any AI call fails). |
| `POST` | `/api/leads/{lead_id}/approve-followup` | Human-in-the-loop approval to set `next_follow_up`. Returns `409 Conflict` if a valid date already exists and `overwrite` is `false`. |
| `POST` | `/api/leads/{lead_id}/acknowledge-duplicate` | Marks a duplicate flag as reviewed without deleting or merging either lead. |
| `GET` | `/api/activity-log` | Returns the chronological audit trail from `backend/data/activity_log.json`. |

---

## Business Rules & Guardrails

1. **Duplicate Detection**: Normalizes emails (`strip().lower()`) and phone numbers (strips spaces/dashes/parentheses, preserves leading `+`), with regex fallback extraction from `latest_note`. `L-104` and `L-105` are both flagged and preserved.
2. **Follow-up Reminders**: Compares `next_follow_up` against `REFERENCE_DATE` (`2026-12-04`). Flags `overdue` (`L-101`, 2 days overdue), `not_set` (`L-102`, `L-103`, `L-105`), and malformed `invalid_date` values safely. Suggests `+1d`, `+3d`, or `+14d` based on urgency.
3. **Priority Scoring**: Combines AI `buying_intent` with deterministic urgency signals (overdue status, near-term deadlines, `Qualified` stage, duplicate review) and outputs an explainable `priority_reason`.
4. **AI Safety & Resilience**: Lead notes are wrapped in `<untrusted_lead_data>` tags with a read-only `SYSTEM_INSTRUCTION` so prompt-injection text inside notes is ignored. Timeouts (`15s`), HTTP `429` rate limits, invalid JSON, and missing keys are isolated per lead so deterministic CRM checks always complete.

---

## Running Tests

```bash
cd backend
./.venv/bin/pytest -v
```

### Included Test Scenarios (`backend/tests/test_crm_rules.py`)
1. **Duplicate detection (`L-104` & `L-105`)**: Verifies email/phone normalization, mutual flagging, and record preservation even after human acknowledgement.
2. **Overdue follow-up (`L-101`)**: Verifies `2026-12-02` vs `2026-12-04` is flagged `overdue` by 2 days and scored `High` priority.
3. **Missing follow-up dates (`L-102` & `L-103`) + overwrite protection**: Verifies suggested dates, approval persistence, `409 Conflict` when attempting to overwrite `L-101` without `overwrite=True`, and success with `overwrite=True`.
4. **Future / low-urgency lead (`L-103`)**: Verifies `Low` priority classification and `+14d` (`2026-12-18`) suggestion.
5. **AI API rate-limit / unavailability**: Verifies `POST /api/crm/run-checks` returns `200 OK`, deterministic checks succeed, and `CRM_CHECK_RUN` + `AI_WARNING` are logged.
6. **Invalid AI JSON & missing API key**: Verifies malformed JSON responses and missing keys are caught cleanly.
7. **Invalid date & note-embedded contact extraction**: Verifies malformed dates (`2026-99-99`) are flagged `invalid_date` and emails embedded in notes are still detected for duplicates.
