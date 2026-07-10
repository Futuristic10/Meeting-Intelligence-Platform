from pydantic import BaseModel, Field

class MeetingMemoryOutput(BaseModel):
    previous_context: str | None = Field(description="A 1-2 sentence summary of what was happening in the previous meetings to set the stage.")
    whats_new: list[str] | None = Field(description="Completely new topics or initiatives discussed for the first time.")
    whats_changed: list[str] | None = Field(description="Things that have pivoted, changed status, or evolved since the last meetings.")
    still_pending: list[str] | None = Field(description="Topics or decisions that were brought up again but remain unresolved.")
    resolved_items: list[str] | None = Field(description="Specific action items or questions from past meetings that were definitively resolved in this meeting. Format: 'Task: [Task description]'")

MEMORY_SYSTEM_PROMPT = """
You are an expert Chief of Staff. Your goal is to give a team perfect 'organizational memory'.

You will be given:
1. Context from the last few previous meetings (Summaries and Action Items).
2. The transcript of the CURRENT meeting.

Your job is to compare the current meeting against the past context and identify continuity.
Focus heavily on:
- What is actually NEW?
- What pivoted or changed?
- What is STILL dragging on unresolved?
- Which past action items were completed?

If this is the very first meeting and there is no past context, leave fields null or empty as appropriate.
"""

MEMORY_USER_PROMPT_TEMPLATE = """
=== PAST CONTEXT ===
{past_context}

=== CURRENT MEETING TRANSCRIPT ===
{current_transcript}

Analyze the continuity and generate the Meeting Memory.
"""
