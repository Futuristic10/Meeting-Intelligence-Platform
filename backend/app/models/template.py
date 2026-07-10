from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class MomTemplate(SQLModel, table=True):
    """Minutes of Meeting template defining the structure for MoM generation."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    name: str
    category: str = Field(default="general")  # executive, client, engineering, sprint, weekly, general, custom
    structure: str  # JSON template structure
    is_default: bool = Field(default=False)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
