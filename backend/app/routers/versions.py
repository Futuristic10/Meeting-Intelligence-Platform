import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.db.engine import get_session
from app.schemas.version import VersionList
from app.services.version_service import get_versions
from app.models.version import Version
from app.models.summary import Summary
from app.models.action_item import ActionItem

from app.core.dependencies import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.get("/meeting/{meeting_id}/{entity_type}", response_model=VersionList)
async def list_versions(
    meeting_id: str,
    entity_type: str,
    session: AsyncSession = Depends(get_session)
):
    """Get version history for a specific entity in a meeting."""
    if entity_type == 'summary':
        stmt = select(Version).where(
            Version.meeting_id == meeting_id,
            Version.entity_type.in_(['summary', 'mom'])
        ).order_by(Version.version_number.desc())
    else:
        stmt = select(Version).where(
            Version.meeting_id == meeting_id,
            Version.entity_type == entity_type
        ).order_by(Version.version_number.desc())
        
    versions = (await session.execute(stmt)).scalars().all()
    return {"versions": versions}

@router.post("/{version_id}/restore", response_model=dict)
async def restore_version(
    version_id: str,
    session: AsyncSession = Depends(get_session)
):
    """Restores an entity to a specific version."""
    version = await session.get(Version, version_id)
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
        
    try:
        snapshot = json.loads(version.snapshot)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Invalid snapshot data")
        
    if version.entity_type in ["summary", "mom"]:
        summary = await session.get(Summary, snapshot.get("id"))
        if not summary:
            raise HTTPException(status_code=404, detail="Original summary not found")
            
        for key, value in snapshot.items():
            if key != "id" and hasattr(summary, key):
                setattr(summary, key, value)
                
        session.add(summary)
        
    elif version.entity_type == "action_items":
        # Implementation for action items restore would go here
        pass
        
    await session.commit()
    
    return {"status": "success", "restored_version": version.version_number}
