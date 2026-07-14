import json
from google import genai
from google.genai import types
from app.core.config import get_settings
from app.prompts.summary import SUMMARY_SYSTEM_PROMPT, SUMMARY_USER_PROMPT_TEMPLATE, SummaryOutput
from app.prompts.action_items import ACTION_ITEMS_SYSTEM_PROMPT, ACTION_ITEMS_USER_PROMPT_TEMPLATE, ActionItemsListOutput
from app.prompts.timeline import TIMELINE_SYSTEM_PROMPT, TIMELINE_USER_PROMPT_TEMPLATE, TimelineListOutput
from app.prompts.memory import MEMORY_SYSTEM_PROMPT, MEMORY_USER_PROMPT_TEMPLATE, MeetingMemoryOutput

settings = get_settings()
client = genai.Client(api_key=settings.GEMINI_API_KEY)

async def generate_summary(transcript: str) -> dict:
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=SUMMARY_USER_PROMPT_TEMPLATE.format(transcript=transcript),
        config=types.GenerateContentConfig(
            system_instruction=SUMMARY_SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=SummaryOutput,
        ),
    )
    parsed = response.parsed
    if not parsed:
        parsed = SummaryOutput.model_validate_json(response.text)
    return parsed.model_dump()

async def generate_templated_summary(transcript: str, template_structure: str) -> str:
    """Generate a custom summary based on a user-defined template, returning HTML directly."""
    prompt = f"""
    You are an expert executive assistant.
    Generate a summary of the following transcript based STRICTLY on the requested template structure.
    Output the final summary as beautifully formatted HTML (using <h2>, <h3>, <ul>, <p>, etc) suitable for a rich text editor.
    Do NOT wrap the output in markdown code blocks, just return raw HTML.
    
    === TEMPLATE STRUCTURE ===
    {template_structure}
    
    === TRANSCRIPT ===
    {transcript}
    """
    
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt
    )
    
    html = response.text.strip()
    if html.startswith("```html"):
        html = html[7:]
    if html.startswith("```"):
        html = html[3:]
    if html.endswith("```"):
        html = html[:-3]
        
    return html.strip()

async def extract_action_items(transcript: str) -> list[dict]:
    """Extract action items from transcript."""
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=ACTION_ITEMS_USER_PROMPT_TEMPLATE.format(transcript=transcript),
        config=types.GenerateContentConfig(
            system_instruction=ACTION_ITEMS_SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=ActionItemsListOutput,
        ),
    )
    
    parsed = response.parsed
    if not parsed:
        parsed = ActionItemsListOutput.model_validate_json(response.text)
    return parsed.model_dump()["items"]

async def generate_timeline(segments_json: str) -> list[dict]:
    """Generate topic timeline from timestamped segments."""
    try:
        segments = json.loads(segments_json)
        # Create a condensed version for the LLM to save tokens
        condensed = ""
        for seg in segments:
            condensed += f"[{seg['start']:.1f}s] {seg['text']}\\n"
    except Exception:
        condensed = segments_json

    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=TIMELINE_USER_PROMPT_TEMPLATE.format(transcript_with_timestamps=condensed),
        config=types.GenerateContentConfig(
            system_instruction=TIMELINE_SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=TimelineListOutput,
        ),
    )
    
    parsed = response.parsed
    if not parsed:
        parsed = TimelineListOutput.model_validate_json(response.text)
    return parsed.model_dump()["entries"]

async def generate_meeting_memory(current_transcript: str, past_meetings_context: str) -> dict:
    """Generate memory continuity between past meetings and current transcript."""
    if not past_meetings_context.strip():
        return {
            "previous_context": None,
            "whats_new": None,
            "whats_changed": None,
            "still_pending": None,
            "resolved_items": None
        }
        
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=MEMORY_USER_PROMPT_TEMPLATE.format(
            past_context=past_meetings_context,
            current_transcript=current_transcript
        ),
        config=types.GenerateContentConfig(
            system_instruction=MEMORY_SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=MeetingMemoryOutput,
        ),
    )
    
    parsed = response.parsed
    if not parsed:
        parsed = MeetingMemoryOutput.model_validate_json(response.text)
    return parsed.model_dump()

async def polish_text(text: str, instruction: str) -> str:
    """Uses Gemini to rewrite or polish a piece of text based on an instruction."""
    prompt = f"Rewrite the following HTML content based on this instruction: {instruction}. Return ONLY the improved HTML, nothing else.\\n\\n{text}"
    
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt
    )
    
    content = response.text
    if content.startswith("```html"):
        content = content[7:]
    if content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
        
    return content.strip()

async def generate_official_mom(
    meeting_title: str,
    date_str: str,
    executive_summary: str,
    decisions: list[dict],
    action_items: list[dict],
    open_issues: list[dict]
) -> str:
    """Generates the official structured Minutes of Meeting (MoM) HTML document."""
    
    prompt = f"""
    You are an expert Chief of Staff. Generate an official Minutes of Meeting (MoM) document in clean, professional HTML format.
    Make it CONCISE, highly readable, and actionable. Do NOT be overly lengthy. Get straight to the point.
    Use proper semantic HTML tags (h1, h2, h3, ul, li, p, strong, table). Do NOT use markdown code fences.

    MEETING DETAILS:
    Title: {meeting_title}
    Date: {date_str}

    EXECUTIVE SUMMARY:
    {executive_summary}

    DECISIONS:
    {json.dumps(decisions, indent=2)}

    ACTION ITEMS:
    {json.dumps(action_items, indent=2)}

    OPEN ISSUES:
    {json.dumps(open_issues, indent=2)}

    Format the MoM exactly like this (use simple inline styles if needed for polish, but keep it clean):
    <div style="font-family: sans-serif; line-height: 1.6;">
        <h1 style="color: #333; margin-bottom: 4px;">Minutes of Meeting: [Title]</h1>
        <p style="color: #666; font-size: 0.9em; border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 24px;">
            <strong>Date:</strong> [Date]
        </p>
        
        <h2 style="color: #222; font-size: 1.2em; margin-top: 24px;">Executive Summary</h2>
        <p style="color: #444; font-size: 0.95em;">[Concise 2-3 sentence summary]</p>

        <h2 style="color: #222; font-size: 1.2em; margin-top: 24px;">Key Decisions</h2>
        <ul style="color: #444; font-size: 0.95em;">
          <li><strong>[Short Decision Title]</strong>: [One line context]</li>
        </ul>

        <h2 style="color: #222; font-size: 1.2em; margin-top: 24px;">Action Items</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 0.95em; margin-bottom: 24px;">
          <thead>
            <tr style="background-color: #f8f9fa; border-bottom: 2px solid #dee2e6;">
                <th style="padding: 8px; text-align: left;">Task</th>
                <th style="padding: 8px; text-align: left;">Owner</th>
                <th style="padding: 8px; text-align: left;">Deadline</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 8px;">[Task]</td>
                <td style="padding: 8px;">[Owner]</td>
                <td style="padding: 8px;">[Deadline]</td>
            </tr>
          </tbody>
        </table>

        <h2 style="color: #222; font-size: 1.2em; margin-top: 24px;">Open Issues</h2>
        <ul style="color: #444; font-size: 0.95em;">
          <li><strong>[Issue Topic]</strong>: [Brief description]</li>
        </ul>

        <hr style="border: 0; border-top: 1px solid #eee; margin: 32px 0 16px 0;" />
        <p style="color: #999; font-size: 0.8em; text-align: center;"><em>Generated by MeetingMind AI</em></p>
    </div>
    """
    
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt
    )
    
    content = response.text
    if content.startswith("```html"):
        content = content[7:]
    if content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
        
    return content.strip()
