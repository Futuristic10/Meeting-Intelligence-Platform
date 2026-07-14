from __future__ import annotations

from app.core.config import get_settings

__all__ = ["get_settings", "get_current_user", "require_admin", "get_current_workspace"]

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select

from app.db.engine import get_session
from app.db.engine import get_session
from app.models.user import User
from app.models.workspace import Workspace
from fastapi import Header

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme), session: AsyncSession = Depends(get_session)) -> User:
    settings = get_settings()
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await session.get(User, user_id)
    if user is None:
        raise credentials_exception
    
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
        
    return user

async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The user doesn't have enough privileges",
        )
    return current_user

async def get_current_workspace(
    x_workspace_id: str | None = Header(None),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session)
) -> str:
    if not x_workspace_id:
        # Fallback to user's first workspace if header not provided
        result = await session.execute(select(Workspace).where(Workspace.owner_id == current_user.id))
        workspace = result.scalars().first()
        if not workspace:
            raise HTTPException(status_code=400, detail="No workspace found for user")
        return workspace.id
        
    # Validate the provided workspace ID belongs to the user
    result = await session.execute(
        select(Workspace).where(Workspace.id == x_workspace_id, Workspace.owner_id == current_user.id)
    )
    workspace = result.scalars().first()
    if not workspace:
        raise HTTPException(status_code=403, detail="Workspace access denied or not found")
        
    return workspace.id
