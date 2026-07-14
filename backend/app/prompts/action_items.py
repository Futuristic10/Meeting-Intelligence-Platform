from pydantic import BaseModel, Field

class ActionItemOutput(BaseModel):
    task: str = Field(description="The specific action to be taken.")
    owner: str | None = Field(description="The person assigned to the task, if mentioned. Null otherwise.")
    deadline: str | None = Field(description="The deadline or timeframe for the task, if mentioned. Null otherwise.")
    confidence_score: float = Field(description="Confidence from 0.0 to 1.0 that this is a real, assigned action item rather than a passing thought.")
    review_status: str = Field(description="Review status: 'verified' if AI has full context (task + owner + deadline all present), 'needs_review' if AI detected ambiguity (missing owner OR deadline, or unclear wording), 'missing_info' if critical information is absent (no task clarity, contradictory info).")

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
- A review status classification:
  * "verified": You have full context — the task is clear, AND the owner is identified, AND the deadline is specified. High confidence that this is a real, actionable item.
  * "needs_review": There is some ambiguity — the owner OR the deadline is missing, or the wording is unclear. A human should review this item to confirm or fill in details.
  * "missing_info": Critical information is absent — the task itself is unclear, there is contradictory information, or both the owner and deadline are missing. This item needs significant human input before it can be acted upon.

Only extract genuine commitments. If someone says "we might want to look into X someday", that has a low confidence score (e.g. 0.3) and review_status "missing_info". If someone says "I will send the report by Friday", that has a high confidence score (0.99) and review_status "verified".
"""

ACTION_ITEMS_USER_PROMPT_TEMPLATE = """
Here is the meeting transcript:

{transcript}

Extract all action items.
"""
