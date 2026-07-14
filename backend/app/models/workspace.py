from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Workspace(SQLModel, table=True):
    """Represents a workspace in the system."""

    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True, index=True)
    name: str
    owner_id: str = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
