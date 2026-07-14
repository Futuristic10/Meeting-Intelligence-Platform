from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Meeting(SQLModel, table=True):
    """Represents a meeting session with its metadata and processing status."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    title: str
    description: str | None = None
    audio_file_path: str | None = None
    duration_seconds: float | None = None
    status: str = Field(default="uploading")  # uploading, transcribing, analyzing, ready, error
    workspace_id: str | None = Field(default=None, foreign_key="workspace.id", index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
