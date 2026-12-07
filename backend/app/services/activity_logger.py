"""Activity logging service for recording CRM check runs, AI errors, and human approvals."""

from datetime import date, datetime, timezone
import uuid

from app.models.schemas import ActivityLogEntry
from app.storage.json_store import JsonStore


class ActivityLogger:
    """Persists human-readable audit events to activity_log.json."""

    def __init__(self, store: JsonStore) -> None:
        self.store = store

    def log(
        self,
        action_type: str,
        details: str,
        reference_date: date,
        lead_id: str | None = None,
    ) -> ActivityLogEntry:
        """Create and persist a new activity log entry."""
        entry = ActivityLogEntry(
            id=f"LOG-{uuid.uuid4().hex[:8].upper()}",
            timestamp=datetime.now(timezone.utc).isoformat(timespec="seconds"),
            reference_date=reference_date.isoformat(),
            action_type=action_type,
            lead_id=lead_id,
            details=details,
        )
        return self.store.append_activity_log(entry)

    def list_entries(self) -> list[ActivityLogEntry]:
        """Return all activity log entries (newest first)."""
        return self.store.load_activity_log()
