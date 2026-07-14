import json
from fastapi import APIRouter, Depends, UploadFile, File, Form, BackgroundTasks, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select, func

from app.db.engine import get_session
from app.schemas.meeting import MeetingRead, MeetingList
from app.models.meeting import Meeting
from app.models.summary import Summary
from app.models.transcript import Transcript
from app.models.action_item import ActionItem
from app.services.meeting_service import create_meeting_with_audio, process_meeting_pipeline
from app.core.dependencies import get_current_user, get_current_workspace

router = APIRouter(dependencies=[Depends(get_current_user)])

@router.post("", response_model=MeetingRead)
async def create_meeting(
    background_tasks: BackgroundTasks,
    title: str = Form(...),
    description: str | None = Form(None),
    template_id: str | None = Form(None),
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    """Uploads an audio file and creates a meeting, then triggers the pipeline."""
    meeting = await create_meeting_with_audio(session, title, description, file, workspace_id)
    
    # Run pipeline in background
    background_tasks.add_task(process_meeting_pipeline, meeting.id, template_id)
    
    return meeting

@router.get("", response_model=MeetingList)
async def list_meetings(
    skip: int = 0,
    limit: int = 20,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    statement = select(Meeting).where(Meeting.workspace_id == workspace_id).order_by(Meeting.created_at.desc()).offset(skip).limit(limit)
    result = await session.execute(statement)
    meetings = result.scalars().all()
    
    count_statement = select(func.count(Meeting.id)).where(Meeting.workspace_id == workspace_id)
    total = (await session.execute(count_statement)).scalar_one()
    
    return {"meetings": meetings, "total": total}

@router.get("/search")
async def search_meetings(
    q: str,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    """Searches across transcript, summary, and action items."""
    if not q or len(q) < 2:
        return {"results": []}
        
    search_term = f"%{q}%"
    
    # We will fetch all meetings that match and group the results
    stmt = select(Meeting).where(Meeting.workspace_id == workspace_id).order_by(Meeting.created_at.desc())
    meetings = (await session.execute(stmt)).scalars().all()
    
    results = []
    
    for meeting in meetings:
        matches = []
        
        # Search transcript
        ts_stmt = select(Transcript).where(Transcript.meeting_id == meeting.id, Transcript.full_text.ilike(search_term))
        transcript = (await session.execute(ts_stmt)).scalar_one_or_none()
        if transcript:
            # Find a rough snippet around the match
            idx = transcript.full_text.lower().find(q.lower())
            if idx != -1:
                start = max(0, idx - 40)
                end = min(len(transcript.full_text), idx + len(q) + 40)
                snippet = "..." + transcript.full_text[start:end] + "..."
                matches.append({"type": "transcript", "snippet": snippet})
                
        # Search summary
        sum_stmt = select(Summary).where(
            Summary.meeting_id == meeting.id, 
            (Summary.executive_summary.ilike(search_term)) | 
            (Summary.meeting_purpose.ilike(search_term)) |
            (Summary.key_decisions.ilike(search_term))
        )
        summary = (await session.execute(sum_stmt)).scalar_one_or_none()
        if summary:
            matches.append({"type": "summary", "snippet": "Match found in meeting summary or decisions."})
            
        # Search action items
        ai_stmt = select(ActionItem).where(ActionItem.meeting_id == meeting.id, ActionItem.task.ilike(search_term))
        action_items = (await session.execute(ai_stmt)).scalars().all()
        for ai in action_items:
            matches.append({"type": "action_item", "snippet": ai.task, "item_id": ai.id})
            
        if matches:
            results.append({
                "meeting_id": meeting.id,
                "meeting_title": meeting.title,
                "matches": matches
            })
            
    return {"results": results}

@router.get("/{meeting_id}", response_model=dict)
async def get_meeting_detail(
    meeting_id: str,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    """Returns the meeting and all its associated intelligence."""
    meeting = await session.get(Meeting, meeting_id)
    if not meeting or meeting.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Get relations manually since we don't have SQLModel relationships explicitly typed for eager load yet
    transcript_result = await session.execute(select(Transcript).where(Transcript.meeting_id == meeting.id))
    transcript = transcript_result.scalar_one_or_none()
    
    summary_result = await session.execute(select(Summary).where(Summary.meeting_id == meeting.id))
    summary = summary_result.scalar_one_or_none()
    
    items_result = await session.execute(select(ActionItem).where(ActionItem.meeting_id == meeting.id))
    action_items = items_result.scalars().all()
    
    # Convert JSON strings in summary to objects for the response
    summary_dict = None
    if summary:
        summary_dict = summary.model_dump()
        for field in ["key_decisions", "risks", "open_questions", "ai_clarification_questions", "meeting_memory", "timeline_entries", "decision_register", "open_issues", "suggested_next_steps"]:
            val = getattr(summary, field)
            if val:
                try:
                    summary_dict[field] = json.loads(val)
                except:
                    pass
                    
    # Format transcript segments
    transcript_dict = None
    if transcript:
        transcript_dict = transcript.model_dump()
        if transcript.segments:
            try:
                transcript_dict["segments"] = json.loads(transcript.segments)
            except:
                pass
    
    return {
        "meeting": meeting,
        "transcript": transcript_dict,
        "summary": summary_dict,
        "action_items": action_items
    }

import os

@router.delete("/{meeting_id}")
async def delete_meeting(
    meeting_id: str,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    meeting = await session.get(Meeting, meeting_id)
    if not meeting or meeting.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Delete audio file if it exists
    if meeting.audio_file_path and os.path.exists(meeting.audio_file_path):
        try:
            os.remove(meeting.audio_file_path)
        except:
            pass
            
    # Delete related entities (simplified, normally we'd set up cascade deletes on relationships)
    await session.execute(select(Transcript).where(Transcript.meeting_id == meeting.id))
    # For MVP with SQLite without PRAGMA foreign_keys=ON enforcing cascade perfectly on async driver, 
    # we just delete the meeting and let DB constraints handle or leave orphaned rows (or explicitly delete them).
    # Since we are using SQLModel without explicit relationship cascades set up in models, we'll explicitly delete:
    await session.execute(Transcript.__table__.delete().where(Transcript.meeting_id == meeting.id))
    await session.execute(Summary.__table__.delete().where(Summary.meeting_id == meeting.id))
    await session.execute(ActionItem.__table__.delete().where(ActionItem.meeting_id == meeting.id))
    
    await session.delete(meeting)
    await session.commit()
    
    return {"status": "success"}

from pydantic import BaseModel
from app.services.ai_service import polish_text

class PolishRequest(BaseModel):
    text: str
    instruction: str

@router.post("/{meeting_id}/polish")
async def polish_meeting_text(
    meeting_id: str,
    request: PolishRequest,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    meeting = await session.get(Meeting, meeting_id)
    if not meeting or meeting.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    rewritten_text = await polish_text(request.text, request.instruction)
    return {"rewritten_text": rewritten_text}



from fastapi.responses import FileResponse
from docx import Document
from bs4 import BeautifulSoup
import tempfile
import os

class ExportRequest(BaseModel):
    content: str

@router.post("/{meeting_id}/export/docx")
async def export_meeting_docx(
    meeting_id: str,
    request: ExportRequest,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    meeting = await session.get(Meeting, meeting_id)
    if not meeting or meeting.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    doc = Document()
    doc.add_heading(meeting.title, 0)
    
    # Very basic HTML to DOCX conversion for MVP
    soup = BeautifulSoup(request.content, "html.parser")
    for element in soup.find_all(['h1', 'h2', 'h3', 'p', 'li']):
        if element.name == 'h1':
            doc.add_heading(element.text, level=1)
        elif element.name == 'h2':
            doc.add_heading(element.text, level=2)
        elif element.name == 'h3':
            doc.add_heading(element.text, level=3)
        elif element.name == 'p':
            doc.add_paragraph(element.text)
        elif element.name == 'li':
            doc.add_paragraph(element.text, style='List Bullet')
            
    temp_path = os.path.join(tempfile.gettempdir(), f"{meeting.title}_MoM.docx")
    doc.save(temp_path)
    
    return FileResponse(
        temp_path, 
        media_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        filename=f"{meeting.title}_MoM.docx"
    )

from xhtml2pdf import pisa

@router.post("/{meeting_id}/export/pdf")
async def export_meeting_pdf(
    meeting_id: str,
    request: ExportRequest,
    session: AsyncSession = Depends(get_session),
    workspace_id: str = Depends(get_current_workspace)
):
    meeting = await session.get(Meeting, meeting_id)
    if not meeting or meeting.workspace_id != workspace_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    html_content = f"""
    <html>
    <head>
        <style>
            body {{ font-family: Helvetica, Arial, sans-serif; }}
            h1 {{ color: #333366; }}
            h2 {{ color: #666699; }}
            p {{ line-height: 1.5; }}
            li {{ margin-bottom: 5px; }}
        </style>
    </head>
    <body>
        <h1>{meeting.title} - Minutes of Meeting</h1>
        {request.content}
    </body>
    </html>
    """
    
    temp_path = os.path.join(tempfile.gettempdir(), f"{meeting.title}_MoM.pdf")
    
    with open(temp_path, "w+b") as result_file:
        pisa_status = pisa.CreatePDF(
            html_content,                
            dest=result_file
        )
        
    if pisa_status.err:
        raise HTTPException(status_code=500, detail="PDF generation failed")
    
    return FileResponse(
        temp_path, 
        media_type='application/pdf',
        filename=f"{meeting.title}_MoM.pdf"
    )
