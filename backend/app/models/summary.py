from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Summary(SQLModel, table=True):
    """AI-generated meeting summary with structured intelligence fields."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    meeting_id: str = Field(foreign_key="meeting.id", index=True)
    meeting_purpose: str | None = None
    executive_summary: str | None = None
    key_decisions: str | None = None  # JSON string
    risks: str | None = None  # JSON string
    open_questions: str | None = None  # JSON string
    ai_clarification_questions: str | None = None  # JSON string
    meeting_memory: str | None = None  # JSON string
    timeline_entries: str | None = None  # JSON string
    decision_register: str | None = None  # JSON string
    open_issues: str | None = None  # JSON string
    suggested_next_steps: str | None = None  # JSON string
    raw_editor_content: str | None = None  # HTML string for TipTap
    mom_content: str | None = None  # HTML string for Official MoM
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
