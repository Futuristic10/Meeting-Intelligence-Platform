from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class VersionRead(BaseModel):
    """Schema for reading a version history entry."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    meeting_id: str
    entity_type: str
    version_number: int
    change_type: str
    snapshot: str
    description: str | None = None
    created_at: datetime


class VersionList(BaseModel):
    """List of version history entries."""

    versions: list[VersionRead]
