from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Version(SQLModel, table=True):
    """Tracks version history for summaries, action items, and minutes of meeting."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    meeting_id: str = Field(foreign_key="meeting.id", index=True)
    entity_type: str  # summary, action_items, mom
    version_number: int
    change_type: str  # ai_generated, ai_improved, user_edited, restored
    snapshot: str  # Full JSON snapshot
    description: str | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
