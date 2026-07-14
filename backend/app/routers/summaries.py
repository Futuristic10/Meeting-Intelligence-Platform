import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from pydantic import BaseModel

from app.db.engine import get_session
from app.schemas.summary import SummaryUpdate, SummaryRead
from app.models.summary import Summary
from app.services.version_service import create_version

from app.core.dependencies import get_current_user

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.put("/{summary_id}", response_model=SummaryRead)
async def update_summary(
    summary_id: str,
    update_data: SummaryUpdate,
    session: AsyncSession = Depends(get_session)
):
    """Updates a summary and creates a version snapshot."""
    summary = await session.get(Summary, summary_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
        
    # Update fields
    update_dict = update_data.model_dump(exclude_unset=True)
    
    # Handle list fields which are stored as JSON strings
    for field in ["key_decisions", "risks", "open_questions"]:
        if field in update_dict and update_dict[field] is not None:
            update_dict[field] = json.dumps(update_dict[field])
            
    for key, value in update_dict.items():
        setattr(summary, key, value)
        
    session.add(summary)
    
    # Create version
    snapshot_dict = summary.model_dump()
    # Serialize datetime for JSON
    snapshot_dict["created_at"] = snapshot_dict["created_at"].isoformat()
    
    await create_version(
        session=session,
        meeting_id=summary.meeting_id,
        entity_type="summary",
        change_type="user_edited",
        snapshot=json.dumps(snapshot_dict),
        description="User manually edited the summary"
    )
    
    await session.commit()
    await session.refresh(summary)
    
    # Format response (parse JSON fields back)
    response_dict = summary.model_dump()
    for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries", "decision_register", "open_issues", "suggested_next_steps"]:
        val = getattr(summary, field)
        if val:
            try:
                response_dict[field] = json.loads(val)
            except:
                pass
                
    return response_dict

class ImproveRequest(BaseModel):
    instruction: str = "Improve grammar and clarity"

@router.post("/{summary_id}/ai-improve", response_model=SummaryRead)
async def ai_improve_summary(
    summary_id: str,
    request: ImproveRequest,
    session: AsyncSession = Depends(get_session)
):
    """Re-runs AI on the current summary content based on an instruction."""
    summary = await session.get(Summary, summary_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
        
    if not summary.raw_editor_content:
        raise HTTPException(status_code=400, detail="No content to improve")
        
    from app.services.ai_service import polish_text
    
    improved_html = await polish_text(summary.raw_editor_content, request.instruction)
    
    summary.raw_editor_content = improved_html
    session.add(summary)
    
    # Create version
    snapshot_dict = summary.model_dump()
    snapshot_dict["created_at"] = snapshot_dict["created_at"].isoformat()
    
    from app.services.version_service import create_version
    await create_version(
        session=session,
        meeting_id=summary.meeting_id,
        entity_type="summary",
        change_type="ai_improved",
        snapshot=json.dumps(snapshot_dict),
        description=f"AI applied: {request.instruction}"
    )
    
    await session.commit()
    await session.refresh(summary)
    
    # Format response (parse JSON fields back)
    response_dict = summary.model_dump()
    for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries", "decision_register", "open_issues", "suggested_next_steps"]:
        val = getattr(summary, field)
        if val:
            try:
                response_dict[field] = json.loads(val)
            except:
                pass
                
    return response_dict

@router.post("/{summary_id}/generate-mom", response_model=SummaryRead)
async def generate_mom(
    summary_id: str,
    session: AsyncSession = Depends(get_session)
):
    """Generates the official MoM based on current summary and action items."""
    from app.models.meeting import Meeting
    from app.models.action_item import ActionItem
    from app.services.ai_service import generate_official_mom
    from app.services.version_service import create_version
    import json
    
    summary = await session.get(Summary, summary_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
        
    meeting = await session.get(Meeting, summary.meeting_id)
    
    ai_stmt = select(ActionItem).where(ActionItem.meeting_id == summary.meeting_id)
    action_items_db = (await session.execute(ai_stmt)).scalars().all()
    
    action_items = []
    for ai in action_items_db:
        ai_dict = ai.model_dump()
        ai_dict["created_at"] = ai_dict["created_at"].isoformat()
        if ai_dict["updated_at"]:
            ai_dict["updated_at"] = ai_dict["updated_at"].isoformat()
        action_items.append(ai_dict)
    
    decisions = []
    if summary.decision_register:
        try:
            decisions = json.loads(summary.decision_register)
        except:
            pass
            
    open_issues = []
    if summary.open_issues:
        try:
            open_issues = json.loads(summary.open_issues)
        except:
            pass
            
    # Remove timezone info for display
    date_str = meeting.created_at.strftime("%Y-%m-%d %H:%M")
    
    mom_html = await generate_official_mom(
        meeting_title=meeting.title,
        date_str=date_str,
        executive_summary=summary.executive_summary or "No summary available.",
        decisions=decisions,
        action_items=action_items,
        open_issues=open_issues
    )
    
    summary.mom_content = mom_html
    session.add(summary)
    
    # Create version
    snapshot_dict = summary.model_dump()
    snapshot_dict["created_at"] = snapshot_dict["created_at"].isoformat()
    
    await create_version(
        session=session,
        meeting_id=summary.meeting_id,
        entity_type="mom",
        change_type="ai_generated",
        snapshot=json.dumps(snapshot_dict),
        description="Official MoM generated by AI"
    )
    
    await session.commit()
    await session.refresh(summary)
    
    # Format response
    response_dict = summary.model_dump()
    for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries", "decision_register", "open_issues", "suggested_next_steps"]:
        val = getattr(summary, field)
        if val:
            try:
                response_dict[field] = json.loads(val)
            except:
                pass
                
    return response_dict
