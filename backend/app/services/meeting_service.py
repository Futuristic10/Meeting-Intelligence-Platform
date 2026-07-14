import os
import json
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from fastapi import UploadFile, HTTPException

from app.models.meeting import Meeting
from app.models.transcript import Transcript
from app.models.summary import Summary
from app.models.action_item import ActionItem
from app.models.version import Version
from app.core.config import get_settings
from app.services import transcription_service, ai_service

settings = get_settings()

async def create_meeting_with_audio(session: AsyncSession, title: str, description: str | None, file: UploadFile, workspace_id: str) -> Meeting:
    # Validate size (simple check, normally done via middleware, but doing it here)
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)
    
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(status_code=413, detail=f"File too large. Max {settings.MAX_UPLOAD_SIZE_MB}MB")
        
    # Save file
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_ext = os.path.splitext(file.filename)[1] if file.filename else ".m4a"
    meeting = Meeting(title=title, description=description, status="uploading", workspace_id=workspace_id)
    session.add(meeting)
    await session.commit()
    await session.refresh(meeting)
    
    file_path = os.path.join(settings.UPLOAD_DIR, f"{meeting.id}{file_ext}")
    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())
        
    meeting.audio_file_path = file_path
    meeting.status = "transcribing"
    session.add(meeting)
    await session.commit()
    await session.refresh(meeting)
    
    return meeting

from app.db.engine import async_session_maker

async def process_meeting_pipeline(meeting_id: str, template_id: str | None = None):
    """Runs the full pipeline: Transcribe -> Analyze (Summary, Action Items, Timeline) -> Ready"""
    async with async_session_maker() as session:
        meeting = await session.get(Meeting, meeting_id)
        if not meeting or not meeting.audio_file_path:
            return
            
        try:
            # 1. Transcribe
            transcription_result = await transcription_service.transcribe_audio(meeting.audio_file_path)
            
            transcript = Transcript(
                meeting_id=meeting.id,
                full_text=transcription_result["text"],
                segments=transcription_result["segments"],
                created_at=datetime.now(timezone.utc)
            )
            session.add(transcript)
            
            meeting.status = "analyzing"
            session.add(meeting)
            await session.commit()

            # 2. Analyze
            # Fetch past 3 meetings for context
            past_meetings_stmt = select(Meeting).where(
                Meeting.id != meeting.id,
                Meeting.status == "ready",
                Meeting.workspace_id == meeting.workspace_id
            ).order_by(Meeting.created_at.desc()).limit(3)
            past_meetings_result = await session.execute(past_meetings_stmt)
            past_meetings = past_meetings_result.scalars().all()
            
            past_context = ""
            if past_meetings:
                for pm in past_meetings:
                    pm_summary_stmt = select(Summary).where(Summary.meeting_id == pm.id)
                    pm_summary = (await session.execute(pm_summary_stmt)).scalar_one_or_none()
                    pm_items_stmt = select(ActionItem).where(ActionItem.meeting_id == pm.id, ActionItem.status != "completed")
                    pm_items = (await session.execute(pm_items_stmt)).scalars().all()
                    
                    past_context += f"Meeting: {pm.title}\n"
                    if pm_summary and pm_summary.executive_summary:
                        past_context += f"Summary: {pm_summary.executive_summary}\n"
                    if pm_items:
                        past_context += "Pending Actions:\n"
                        for item in pm_items:
                            past_context += f"- [Task ID: {item.id}] {item.task} (Owner: {item.owner or 'Unassigned'})\n"
                    past_context += "\n"

            # Generate Memory
            memory_task = ai_service.generate_meeting_memory(transcript.full_text, past_context)
            
            # Generate Summary
            async def fetch_summary():
                if template_id:
                    from app.models.template import MomTemplate
                    template = await session.get(MomTemplate, template_id)
                    if template:
                        html = await ai_service.generate_templated_summary(transcript.full_text, template.structure)
                        return {"templated_html": html}
                return await ai_service.generate_summary(transcript.full_text)
                
            summary_task = fetch_summary()
            
            # Generate Action Items
            action_items_task = ai_service.extract_action_items(transcript.full_text)
            
            # Generate Timeline
            timeline_task = ai_service.generate_timeline(transcript.segments)
            
            import asyncio
            memory_data, summary_result, action_items_data, timeline_data = await asyncio.gather(
                memory_task, summary_task, action_items_task, timeline_task
            )
            
            templated_html = summary_result.get("templated_html") if "templated_html" in summary_result else None
            summary_data = summary_result if not templated_html else {}
            
            # 3. Store Results
            summary = Summary(
                meeting_id=meeting.id,
                meeting_purpose=summary_data.get("meeting_purpose"),
                executive_summary=summary_data.get("executive_summary"),
                key_decisions=json.dumps(summary_data.get("key_decisions", [])) if not templated_html else None,
                risks=json.dumps(summary_data.get("risks", [])) if not templated_html else None,
                open_questions=json.dumps(summary_data.get("open_questions", [])) if not templated_html else None,
                decision_register=json.dumps(summary_data.get("decision_register", [])) if not templated_html else None,
                open_issues=json.dumps(summary_data.get("open_issues", [])) if not templated_html else None,
                suggested_next_steps=json.dumps(summary_data.get("suggested_next_steps", [])) if not templated_html else None,
                timeline_entries=json.dumps(timeline_data),
                meeting_memory=json.dumps(memory_data) if memory_data else None,
                raw_editor_content=templated_html,
                created_at=datetime.now(timezone.utc)
            )
            session.add(summary)
            
            # Mark resolved past items
            if memory_data and memory_data.get("resolved_items"):
                import re
                for resolved_text in memory_data["resolved_items"]:
                    match = re.search(r"Task ID: ([a-f0-9\-]+)", resolved_text, re.IGNORECASE)
                    if match:
                        task_id = match.group(1)
                        past_item = await session.get(ActionItem, task_id)
                        if past_item and past_item.status != "completed":
                            past_item.status = "completed"
                            past_item.updated_at = datetime.now(timezone.utc)
                            session.add(past_item)

            clarification_questions = []

            for item in action_items_data:
                confidence = item.get("confidence_score")
                review_status = item.get("review_status", "verified")
                
                if review_status == "needs_review":
                    clarification_questions.append({
                        "question": f"Review needed for action item: '{item.get('task')}'.",
                        "context": "There is some ambiguity regarding the owner or deadline.",
                        "type": "action_item"
                    })
                elif review_status == "missing_info":
                    clarification_questions.append({
                        "question": f"Missing info for action item: '{item.get('task')}'.",
                        "context": "Critical information is missing (e.g. no clear task, contradictory details).",
                        "type": "action_item"
                    })

                action_item = ActionItem(
                    meeting_id=meeting.id,
                    task=item.get("task", ""),
                    owner=item.get("owner"),
                    deadline=item.get("deadline"),
                    confidence_score=confidence,
                    review_status=review_status,
                    status="pending",
                    created_at=datetime.now(timezone.utc),
                    updated_at=datetime.now(timezone.utc)
                )
                session.add(action_item)
                
            existing_clarifications = summary_data.get("ai_clarification_questions", [])
            if existing_clarifications is None:
                existing_clarifications = []
            all_clarifications = existing_clarifications + clarification_questions
            
            if all_clarifications:
                summary.ai_clarification_questions = json.dumps(all_clarifications)
                
            meeting.status = "ready"
            session.add(meeting)
            await session.commit()
            
        except Exception as e:
            print(f"Error processing meeting {meeting_id}: {e}")
            meeting.status = "error"
            session.add(meeting)
            await session.commit()
