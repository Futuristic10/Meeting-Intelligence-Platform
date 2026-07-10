from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Transcript(SQLModel, table=True):
    """Stores the full transcript and time-stamped segments for a meeting."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    meeting_id: str = Field(foreign_key="meeting.id", index=True)
    full_text: str
    segments: str | None = None  # JSON string — list of {start, end, text, speaker?}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
