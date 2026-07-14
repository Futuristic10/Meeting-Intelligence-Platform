from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ActionItemCreate(BaseModel):
    """Schema for creating a new action item."""

    task: str
    owner: str | None = None
    deadline: str | None = None
    confidence_score: float | None = None
    review_status: str | None = None
    status: str = "pending"


class ActionItemUpdate(BaseModel):
    """Schema for updating an existing action item."""

    task: str | None = None
    owner: str | None = None
    deadline: str | None = None
    confidence_score: float | None = None
    review_status: str | None = None
    status: str | None = None


class ActionItemRead(BaseModel):
    """Schema for reading an action item — maps from the ActionItem ORM model."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    meeting_id: str
    task: str
    owner: str | None = None
    deadline: str | None = None
    confidence_score: float | None = None
    review_status: str | None = None
    status: str
    created_at: datetime
    updated_at: datetime
