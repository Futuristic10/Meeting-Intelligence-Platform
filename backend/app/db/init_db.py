from __future__ import annotations

import os

from sqlmodel import SQLModel

from app.db.engine import engine
from app.core.config import get_settings

# Import all models so they register their tables with SQLModel.metadata
import app.models  # noqa: F401


async def init_db() -> None:
    """Create all database tables and ensure required directories exist."""
    settings = get_settings()

    # Ensure data/ and uploads/ directories exist
    os.makedirs("data", exist_ok=True)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
