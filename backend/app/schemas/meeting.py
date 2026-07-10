from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MeetingCreate(BaseModel):
    """Schema for creating a new meeting."""

    title: str
    description: str | None = None


class MeetingUpdate(BaseModel):
    """Schema for updating an existing meeting."""

    title: str | None = None
    description: str | None = None


class MeetingRead(BaseModel):
    """Schema for reading a meeting — maps directly from the Meeting ORM model."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str | None = None
    audio_file_path: str | None = None
    duration_seconds: float | None = None
    status: str
    created_at: datetime
    updated_at: datetime


class MeetingList(BaseModel):
    """Paginated list of meetings."""

    meetings: list[MeetingRead]
    total: int
