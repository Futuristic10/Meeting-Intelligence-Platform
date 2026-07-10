import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from pydantic import BaseModel

from app.db.engine import get_session
from app.schemas.summary import SummaryUpdate, SummaryRead
from app.models.summary import Summary
from app.services.version_service import create_version

router = APIRouter()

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
    for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries"]:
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
        
    from openai import AsyncOpenAI
    from app.core.config import get_settings
    settings = get_settings()
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    
    prompt = f"You are an expert editor. Improve the following HTML content based on this instruction: {request.instruction}. Return ONLY the improved HTML, nothing else.\n\n{summary.raw_editor_content}"
    
    completion = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[{"role": "user", "content": prompt}]
    )
    
    improved_html = completion.choices[0].message.content.strip()
    
    # Clean up markdown code blocks if the model wrapped the HTML
    if improved_html.startswith("```html"):
        improved_html = improved_html[7:]
    if improved_html.startswith("```"):
        improved_html = improved_html[3:]
    if improved_html.endswith("```"):
        improved_html = improved_html[:-3]
        
    improved_html = improved_html.strip()
    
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
    
    # Format response
    response_dict = summary.model_dump()
    for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries"]:
        val = getattr(summary, field)
        if val:
            try:
                response_dict[field] = json.loads(val)
            except:
                pass
                
    return response_dict
