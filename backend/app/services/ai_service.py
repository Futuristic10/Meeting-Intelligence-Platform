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
            condensed += f"[{seg['start']:.1f}s] {seg['text']}\n"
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
    """Rewrite a specific block of text based on an instruction."""
    prompt = f"""
    You are an expert AI writing assistant for meeting notes.
    Rewrite the following text based ONLY on the user's instruction: "{instruction}"
    
    Output ONLY the rewritten text. Maintain the original HTML formatting if any is present, unless the instruction specifically asks to change formatting (e.g. 'Bullet Points').
    Do NOT wrap the output in markdown code blocks.
    
    === TEXT TO REWRITE ===
    {text}
    """
    
    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt
    )
    
    rewritten = response.text.strip()
    if rewritten.startswith("```html"):
        rewritten = rewritten[7:]
    if rewritten.startswith("```"):
        rewritten = rewritten[3:]
    if rewritten.endswith("```"):
        rewritten = rewritten[:-3]
        
    return rewritten.strip()


