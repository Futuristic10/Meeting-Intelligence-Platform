from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TemplateCreate(BaseModel):
    """Schema for creating a new MoM template."""

    name: str
    category: str = "custom"
    structure: str  # JSON template structure


class TemplateUpdate(BaseModel):
    """Schema for updating an existing MoM template."""

    name: str | None = None
    category: str | None = None
    structure: str | None = None


class TemplateRead(BaseModel):
    """Schema for reading a MoM template — maps from the MomTemplate ORM model."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    category: str
    structure: str
    is_default: bool
    created_at: datetime
    updated_at: datetime
