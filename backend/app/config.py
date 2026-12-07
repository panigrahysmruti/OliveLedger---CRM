"""Application configuration and injectable reference date utilities."""

from datetime import date
import os
from pathlib import Path
from dotenv import load_dotenv

# Base directories
BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_DIR = BACKEND_DIR / "data"

# Load .env from project root or backend directory without overriding explicit env vars
load_dotenv(PROJECT_ROOT / ".env", override=False)
load_dotenv(BACKEND_DIR / ".env", override=False)

# Assignment-mandated reference date: December 4, 2026
DEFAULT_REFERENCE_DATE = date(2026, 12, 4)


def get_reference_date(override: date | None = None) -> date:
    """Return the active business reference date (never the system clock).

    Order of precedence:
    1. Explicit `override` argument (used in tests or request-level injection)
    2. `REFERENCE_DATE` environment variable (YYYY-MM-DD)
    3. `DEFAULT_REFERENCE_DATE` (2026-12-04)
    """
    if override is not None:
        return override

    env_val = os.getenv("REFERENCE_DATE", "").strip()
    if env_val:
        try:
            return date.fromisoformat(env_val)
        except ValueError:
            pass

    return DEFAULT_REFERENCE_DATE


def get_ai_provider() -> str:
    """Return configured AI provider ('groq' or 'gemini')."""
    explicit = os.getenv("AI_PROVIDER", "").strip().lower()
    if explicit in ("groq", "gemini"):
        return explicit
    if get_groq_api_key():
        return "groq"
    return "gemini"


def get_groq_api_key() -> str:
    """Load the Groq API key strictly from environment variables."""
    key = os.getenv("GROQ_API_KEY", "").strip()
    return "" if key == "your_groq_api_key_here" else key


def get_groq_model() -> str:
    """Return the configured Groq model name."""
    return os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"


def get_gemini_api_key() -> str:
    """Load the Gemini API key strictly from environment variables."""
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return "" if key == "your_gemini_api_key_here" else key


def get_gemini_model() -> str:
    """Return the configured Gemini model name."""
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
