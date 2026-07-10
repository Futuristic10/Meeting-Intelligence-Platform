from pydantic import BaseModel, Field

class ActionItemOutput(BaseModel):
    task: str = Field(description="The specific action to be taken.")
    owner: str | None = Field(description="The person assigned to the task, if mentioned. Null otherwise.")
    deadline: str | None = Field(description="The deadline or timeframe for the task, if mentioned. Null otherwise.")
    confidence_score: float = Field(description="Confidence from 0.0 to 1.0 that this is a real, assigned action item rather than a passing thought.")

class ActionItemsListOutput(BaseModel):
    items: list[ActionItemOutput]

ACTION_ITEMS_SYSTEM_PROMPT = """
You are an expert project manager.
Your task is to analyze a meeting transcript and extract all action items and next steps.

For each item, identify:
- What exactly needs to be done
- Who is responsible
- When is it due
- How confident you are that this was actually committed to (vs just suggested)

Only extract genuine commitments. If someone says "we might want to look into X someday", that has a low confidence score (e.g. 0.3). If someone says "I will send the report by Friday", that has a high confidence score (0.99).
"""

ACTION_ITEMS_USER_PROMPT_TEMPLATE = """
Here is the meeting transcript:

{transcript}

Extract all action items.
"""
