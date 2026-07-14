from __future__ import annotations

from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.db.init_db import init_db


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan — runs init_db on startup."""
    await init_db()
    yield


settings = get_settings()

app = FastAPI(
    title="MeetingMind API",
    version="1.0.0",
    description="AI Meeting Intelligence Platform — transforms meetings into structured, actionable team memory.",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers (will be added as they are implemented)
# ---------------------------------------------------------------------------
from app.routers import auth, meetings, summaries, versions, templates, action_items, admin
app.include_router(auth.router, prefix="/api", tags=["Auth"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(meetings.router, prefix="/api/meetings", tags=["Meetings"])
# app.include_router(transcripts.router, prefix="/api/transcripts", tags=["Transcripts"])
app.include_router(summaries.router, prefix="/api/summaries", tags=["Summaries"])
app.include_router(action_items.router, prefix="/api/action-items", tags=["Action Items"])
app.include_router(versions.router, prefix="/api/versions", tags=["Versions"])
app.include_router(templates.router, prefix="/api/templates", tags=["Templates"])


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------
@app.get("/api/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    """Simple health-check endpoint."""
    return {"status": "healthy", "version": "1.0.0"}
