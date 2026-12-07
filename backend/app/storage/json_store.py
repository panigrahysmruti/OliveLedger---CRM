"""Thread-safe JSON storage layer for leads and activity logs."""

import json
from pathlib import Path
from threading import Lock
from typing import Any

from app.config import DATA_DIR
from app.models.schemas import ActivityLogEntry, Lead


class JsonStore:
    """Manages reading and atomic writing of leads.json and activity_log.json."""

    def __init__(
        self,
        leads_path: Path | None = None,
        activity_log_path: Path | None = None,
    ) -> None:
        self.leads_path = leads_path or (DATA_DIR / "leads.json")
        self.activity_log_path = activity_log_path or (DATA_DIR / "activity_log.json")
        self._lock = Lock()
        self._ensure_files()

    def _ensure_files(self) -> None:
        self.leads_path.parent.mkdir(parents=True, exist_ok=True)
        self.activity_log_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.leads_path.exists():
            self._atomic_write(self.leads_path, [])
        if not self.activity_log_path.exists():
            self._atomic_write(self.activity_log_path, [])

    @staticmethod
    def _atomic_write(path: Path, data: Any) -> None:
        tmp_path = path.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        tmp_path.replace(path)

    def load_leads(self) -> list[Lead]:
        with self._lock:
            raw = json.loads(self.leads_path.read_text(encoding="utf-8"))
            return [Lead.model_validate(item) for item in raw]

    def save_leads(self, leads: list[Lead]) -> None:
        with self._lock:
            payload = [lead.model_dump() for lead in leads]
            self._atomic_write(self.leads_path, payload)

    def get_lead(self, lead_id: str) -> Lead | None:
        for lead in self.load_leads():
            if lead.id == lead_id:
                return lead
        return None

    def update_lead(self, updated_lead: Lead) -> Lead:
        with self._lock:
            raw = json.loads(self.leads_path.read_text(encoding="utf-8"))
            leads = [Lead.model_validate(item) for item in raw]
            for idx, existing in enumerate(leads):
                if existing.id == updated_lead.id:
                    leads[idx] = updated_lead
                    self._atomic_write(self.leads_path, [l.model_dump() for l in leads])
                    return updated_lead
            raise KeyError(f"Lead '{updated_lead.id}' not found")

    def add_lead(self, lead: Lead) -> Lead:
        with self._lock:
            raw = json.loads(self.leads_path.read_text(encoding="utf-8"))
            leads = [Lead.model_validate(item) for item in raw]
            leads.append(lead)
            self._atomic_write(self.leads_path, [l.model_dump() for l in leads])
            return lead

    def load_activity_log(self) -> list[ActivityLogEntry]:
        with self._lock:
            raw = json.loads(self.activity_log_path.read_text(encoding="utf-8"))
            return [ActivityLogEntry.model_validate(item) for item in raw]

    def append_activity_log(self, entry: ActivityLogEntry) -> ActivityLogEntry:
        with self._lock:
            raw = json.loads(self.activity_log_path.read_text(encoding="utf-8"))
            entries = [ActivityLogEntry.model_validate(item) for item in raw]
            entries.insert(0, entry)  # Newest first for dashboard display
            self._atomic_write(self.activity_log_path, [e.model_dump() for e in entries])
            return entry
