import os
import json
from google import genai
from google.genai import types
from pydantic import BaseModel
from app.core.config import get_settings

settings = get_settings()
client = genai.Client(api_key=settings.GEMINI_API_KEY)

class SegmentOutput(BaseModel):
    start: float
    end: float
    text: str

class TranscriptionOutput(BaseModel):
    text: str
    segments: list[SegmentOutput]

async def transcribe_audio(file_path: str) -> dict:
    """
    Transcribes an audio file using Gemini 2.5 Flash.
    Returns the transcript with word-level timestamps.
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Audio file not found: {file_path}")

    # Upload the audio file to Google AI
    # (Note: Google's File API automatically infers mime-type from extension)
    uploaded_file = await client.aio.files.upload(file=file_path)
    
    prompt = "Listen to this audio file and transcribe it accurately. Create logical, timestamped segments."

    response = await client.aio.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=[uploaded_file, prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=TranscriptionOutput,
            temperature=0.0,
        ),
    )
    
    parsed = response.parsed
    if not parsed:
        # Fallback if parsing failed
        raw_json = response.text
        parsed = TranscriptionOutput.model_validate_json(raw_json)

    # Format the segments as a JSON string for the database
    formatted_segments = [
        {"start": seg.start, "end": seg.end, "text": seg.text} 
        for seg in parsed.segments
    ]

    return {
        "text": parsed.text,
        "segments": json.dumps(formatted_segments)
    }
