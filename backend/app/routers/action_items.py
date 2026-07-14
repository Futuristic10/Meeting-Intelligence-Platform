from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.db.engine import get_session
from app.models.action_item import ActionItem

from app.core.dependencies import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

class ActionItemStatusUpdate(BaseModel):
    status: str

@router.patch("/{item_id}")
async def update_action_item_status(
    item_id: str,
    update_data: ActionItemStatusUpdate,
    session: AsyncSession = Depends(get_session)
):
    """Updates the status of an action item."""
    if update_data.status not in ["pending", "in_progress", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    item = await session.get(ActionItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Action item not found")

    item.status = update_data.status
    session.add(item)
    await session.commit()
    await session.refresh(item)
    
    return item
