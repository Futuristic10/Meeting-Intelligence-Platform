from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TimelineEntry(BaseModel):
    """A single timestamped event within a meeting."""

    timestamp_seconds: float
    label: str


class ClarificationQuestion(BaseModel):
    """An AI-generated question seeking clarification on an ambiguous meeting topic."""

    question: str
    context: str | None = None
    type: str = "general"


class MeetingMemory(BaseModel):
    """Contextual memory connecting this meeting to previous ones."""

    previous_context: str | None = None
    whats_new: list[str] | None = None
    whats_changed: list[str] | None = None
    still_pending: list[str] | None = None
    resolved_items: list[str] | None = None


class SummaryRead(BaseModel):
    """Schema for reading a summary — parses JSON string fields into typed Python objects."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    meeting_id: str
    meeting_purpose: str | None = None
    executive_summary: str | None = None
    key_decisions: list[str] | None = None
    risks: list[str] | None = None
    open_questions: list[str] | None = None
    ai_clarification_questions: list[ClarificationQuestion] | None = None
    meeting_memory: MeetingMemory | None = None
    timeline_entries: list[TimelineEntry] | None = None
    raw_editor_content: str | None = None
    decision_register: list[dict] | None = None
    open_issues: list[dict] | None = None
    suggested_next_steps: list[str] | None = None
    mom_content: str | None = None
    created_at: datetime


class SummaryUpdate(BaseModel):
    """Schema for updating editable summary fields."""

    meeting_purpose: str | None = None
    executive_summary: str | None = None
    key_decisions: list[str] | None = None
    risks: list[str] | None = None
    open_questions: list[str] | None = None
    raw_editor_content: str | None = None
    decision_register: list[dict] | None = None
    open_issues: list[dict] | None = None
    suggested_next_steps: list[str] | None = None
    mom_content: str | None = None
