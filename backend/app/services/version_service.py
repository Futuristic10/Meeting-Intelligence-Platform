from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models.version import Version
from app.models.summary import Summary
from app.models.action_item import ActionItem
from app.models.template import MomTemplate

async def create_version(
    session: AsyncSession,
    meeting_id: str,
    entity_type: str,
    change_type: str,
    snapshot: str,
    description: str | None = None
) -> Version:
    """Creates a new version record for an entity."""
    # Find latest version number
    statement = select(Version).where(
        Version.meeting_id == meeting_id,
        Version.entity_type == entity_type
    ).order_by(Version.version_number.desc())
    
    result = await session.execute(statement)
    latest = result.scalars().first()
    next_version_num = (latest.version_number + 1) if latest else 1

    version = Version(
        meeting_id=meeting_id,
        entity_type=entity_type,
        version_number=next_version_num,
        change_type=change_type,
        snapshot=snapshot,
        description=description,
        created_at=datetime.now(timezone.utc)
    )
    
    session.add(version)
    await session.commit()
    await session.refresh(version)
    return version

async def get_versions(session: AsyncSession, meeting_id: str, entity_type: str) -> list[Version]:
    """Retrieves all versions for a specific entity in a meeting, ordered newest first."""
    statement = select(Version).where(
        Version.meeting_id == meeting_id,
        Version.entity_type == entity_type
    ).order_by(Version.version_number.desc())
    
    result = await session.execute(statement)
    return result.scalars().all()
