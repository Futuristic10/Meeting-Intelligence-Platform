from pydantic import BaseModel, Field

class DecisionEntry(BaseModel):
    date: str = Field(description="The date the decision was made or discussed, if mentioned. Use ISO format or the raw text.")
    decision: str = Field(description="The actual decision that was made.")

class OpenIssue(BaseModel):
    issue: str = Field(description="A clear description of the open issue.")
    status: str = Field(description="The status of the issue: 'pending', 'blocked', or 'waiting'.")

class SummaryOutput(BaseModel):
    meeting_purpose: str = Field(description="The primary reason this meeting took place (1-2 sentences).")
    executive_summary: str = Field(description="A concise summary of the entire meeting, focusing on key takeaways.")
    key_decisions: list[str] = Field(description="A list of final decisions made during the meeting.")
    risks: list[str] = Field(description="Any risks, issues, or blockers identified.")
    open_questions: list[str] = Field(description="Questions raised that were not resolved by the end of the meeting.")
    decision_register: list[DecisionEntry] = Field(description="A structured register of all decisions made, with dates if mentioned.")
    open_issues: list[OpenIssue] = Field(description="Issues that remain unresolved, with their current status (pending, blocked, or waiting).")
    suggested_next_steps: list[str] = Field(description="Recommended next steps or follow-up actions based on the meeting discussion.")

SUMMARY_SYSTEM_PROMPT = """
You are an expert executive assistant and technical PM.
Your task is to analyze a meeting transcript and extract structured intelligence.

Focus on:
1. Accuracy: Do not hallucinate. Only extract what was actually discussed.
2. Conciseness: Be direct and professional.
3. Structure: Separate casual chatter from actual business value.

You must extract:
- The meeting purpose (why this meeting happened)
- An executive summary (key takeaways)
- Key decisions made during the meeting
- Risks, issues, or blockers identified
- Open questions that were not resolved
- A decision register: a structured list of all decisions with dates if mentioned
- Open issues: unresolved issues with their status (pending, blocked, or waiting)
- Suggested next steps: recommended follow-up actions based on what was discussed

You will be provided with the full transcript of the meeting.
"""

SUMMARY_USER_PROMPT_TEMPLATE = """
Here is the meeting transcript:

{transcript}

Please provide the structured summary.
"""
