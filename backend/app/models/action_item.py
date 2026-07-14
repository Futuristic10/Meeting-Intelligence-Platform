from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class ActionItem(SQLModel, table=True):
    """An actionable task extracted from a meeting, with owner and deadline tracking."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    meeting_id: str = Field(foreign_key="meeting.id", index=True)
    task: str
    owner: str | None = None
    deadline: str | None = None
    confidence_score: float | None = None
    review_status: str | None = None  # verified, needs_review, missing_info
    status: str = Field(default="pending")  # pending, in_progress, completed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
