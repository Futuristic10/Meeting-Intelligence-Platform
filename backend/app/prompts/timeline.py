from pydantic import BaseModel, Field

class TimelineEntryOutput(BaseModel):
    timestamp_seconds: float = Field(description="The start time of this topic in seconds.")
    label: str = Field(description="A short, descriptive label for the topic (2-5 words max).")

class TimelineListOutput(BaseModel):
    entries: list[TimelineEntryOutput]

TIMELINE_SYSTEM_PROMPT = """
You are an expert meeting archivist.
Your task is to generate a chronological index (table of contents) for a meeting based on its transcript.

The transcript will include timestamps for each segment.
Identify the major topic shifts and create a clean timeline.
Do NOT create an entry for every single line. Only create entries when the subject matter significantly changes.
Keep labels short and punchy (e.g. "Q3 Budget Review", "Architecture Debate").
"""

TIMELINE_USER_PROMPT_TEMPLATE = """
Here is the timestamped transcript:

{transcript_with_timestamps}

Generate the topic timeline.
"""
