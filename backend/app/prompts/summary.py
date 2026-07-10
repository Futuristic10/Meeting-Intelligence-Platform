from pydantic import BaseModel, Field

class SummaryOutput(BaseModel):
    meeting_purpose: str = Field(description="The primary reason this meeting took place (1-2 sentences).")
    executive_summary: str = Field(description="A concise summary of the entire meeting, focusing on key takeaways.")
    key_decisions: list[str] = Field(description="A list of final decisions made during the meeting.")
    risks: list[str] = Field(description="Any risks, issues, or blockers identified.")
    open_questions: list[str] = Field(description="Questions raised that were not resolved by the end of the meeting.")

SUMMARY_SYSTEM_PROMPT = """
You are an expert executive assistant and technical PM.
Your task is to analyze a meeting transcript and extract structured intelligence.

Focus on:
1. Accuracy: Do not hallucinate. Only extract what was actually discussed.
2. Conciseness: Be direct and professional.
3. Structure: Separate casual chatter from actual business value.

You will be provided with the full transcript of the meeting.
"""

SUMMARY_USER_PROMPT_TEMPLATE = """
Here is the meeting transcript:

{transcript}

Please provide the structured summary.
"""
