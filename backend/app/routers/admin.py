from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select, func
from pydantic import BaseModel
from typing import Any

from app.db.engine import get_session
from app.models.user import User
from app.models.meeting import Meeting
from app.core.dependencies import require_admin
import os

router = APIRouter(tags=["admin"])

class AdminStatsResponse(BaseModel):
    total_users: int
    total_meetings: int
    meetings_today: int
    active_users: int
    storage_used_mb: float
    success_rate: float

class UserStatusUpdate(BaseModel):
    is_active: bool

@router.get("/stats", response_model=AdminStatsResponse)
async def get_admin_stats(
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    # Get total users
    users_result = await session.execute(select(func.count(User.id)).where(User.deleted_at == None))
    total_users = users_result.scalar() or 0
    
    # Get active users
    active_users_result = await session.execute(select(func.count(User.id)).where(User.is_active == True, User.deleted_at == None))
    active_users = active_users_result.scalar() or 0
    
    # Get total meetings
    meetings_result = await session.execute(select(func.count(Meeting.id)))
    total_meetings = meetings_result.scalar() or 0
    
    # Storage used (rough estimate from uploads dir)
    storage_mb = 0
    uploads_dir = "./uploads"
    if os.path.exists(uploads_dir):
        total_size = sum(os.path.getsize(os.path.join(dirpath, filename)) for dirpath, _, filenames in os.walk(uploads_dir) for filename in filenames)
        storage_mb = round(total_size / (1024 * 1024), 2)
        
    return AdminStatsResponse(
        total_users=total_users,
        total_meetings=total_meetings,
        meetings_today=0, # Placeholder for now
        active_users=active_users,
        storage_used_mb=storage_mb,
        success_rate=98.5 # Placeholder for now
    )

@router.get("/users")
async def get_all_users(
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    result = await session.execute(select(User).where(User.deleted_at == None))
    users = result.scalars().all()
    # Mask password
    return [
        {
            "id": u.id,
            "email": u.email,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "created_at": u.created_at
        } for u in users
    ]

@router.patch("/users/{user_id}/status")
async def update_user_status(
    user_id: str,
    status_update: UserStatusUpdate,
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot change your own status")
        
    user = await session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.is_active = status_update.is_active
    session.add(user)
    await session.commit()
    
    return {"message": "User status updated"}

@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
    user = await session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    from datetime import datetime, timezone
    user.deleted_at = datetime.now(timezone.utc)
    session.add(user)
    await session.commit()
    
    return {"message": "User soft deleted"}

@router.get("/users/deleted")
async def get_deleted_users(
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    result = await session.execute(select(User).where(User.deleted_at != None))
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "created_at": u.created_at,
            "deleted_at": u.deleted_at
        } for u in users
    ]

@router.post("/users/{user_id}/restore")
async def restore_user(
    user_id: str,
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    user = await session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.deleted_at = None
    session.add(user)
    await session.commit()
    
    return {"message": "User restored"}

@router.delete("/users/{user_id}/hard")
async def hard_delete_user(
    user_id: str,
    admin: User = Depends(require_admin),
    session: AsyncSession = Depends(get_session)
) -> Any:
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
    user = await session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    await session.delete(user)
    await session.commit()
    
    return {"message": "User permanently deleted"}
