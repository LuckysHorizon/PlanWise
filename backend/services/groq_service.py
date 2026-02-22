from groq import AsyncGroq
from typing import List, Dict, Any, Optional
from config import get_settings
import json

settings = get_settings()
groq_client = AsyncGroq(api_key=settings.GROQ_API_KEY)

MODEL = "llama-3.3-70b-versatile"

# Tool definitions for Groq function calling
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "create_event",
            "description": "Create a new event/task for the user",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "Event title"},
                    "date": {"type": "string", "description": "Event date in YYYY-MM-DD format"},
                    "start_time": {"type": "string", "description": "Start time in HH:MM format"},
                    "end_time": {"type": "string", "description": "End time in HH:MM format"},
                    "venue_name": {"type": "string", "description": "Venue or location name"},
                    "venue_address": {"type": "string", "description": "Full venue address"},
                    "description": {"type": "string", "description": "Event description"},
                    "event_type": {
                        "type": "string",
                        "enum": ["meeting", "appointment", "social", "sports", "entertainment", "education", "holiday", "other"],
                        "description": "Category of the event",
                    },
                },
                "required": ["title", "date"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_events",
            "description": "List/query user events",
            "parameters": {
                "type": "object",
                "properties": {
                    "date": {"type": "string", "description": "Filter by specific date YYYY-MM-DD"},
                    "date_from": {"type": "string", "description": "Filter from date YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "Filter to date YYYY-MM-DD"},
                    "query": {"type": "string", "description": "Search query for event title/description"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "update_event",
            "description": "Update an existing event",
            "parameters": {
                "type": "object",
                "properties": {
                    "event_id": {"type": "string", "description": "Event ID to update"},
                    "title": {"type": "string"},
                    "date": {"type": "string"},
                    "start_time": {"type": "string"},
                    "end_time": {"type": "string"},
                    "venue_name": {"type": "string"},
                    "venue_address": {"type": "string"},
                    "description": {"type": "string"},
                },
                "required": ["event_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "delete_event",
            "description": "Delete an event",
            "parameters": {
                "type": "object",
                "properties": {
                    "event_id": {"type": "string", "description": "Event ID to delete"},
                },
                "required": ["event_id"],
            },
        },
    },
]

# Map anything Groq might generate to a valid EventType
EVENT_TYPE_MAP = {
    "meeting": "meeting", "appointment": "appointment", "social": "social",
    "sports": "sports", "entertainment": "entertainment", "education": "education",
    "holiday": "holiday", "other": "other",
    # Common alternatives Groq might produce
    "conference": "meeting", "seminar": "education", "workshop": "education",
    "party": "social", "concert": "entertainment", "wedding": "social",
    "birthday": "social", "reminder": "appointment", "task": "appointment",
    "sport": "sports", "game": "sports", "match": "sports",
    "vacation": "holiday", "travel": "holiday", "trip": "holiday",
    "class": "education", "lecture": "education", "training": "education",
}


def normalize_event_type(raw: str) -> str:
    """Map any event_type value to a valid EventType enum value."""
    if not raw:
        return "other"
    return EVENT_TYPE_MAP.get(raw.lower().strip(), "other")


SYSTEM_PROMPT = """You are PlanWise AI, an intelligent personal scheduling assistant.
You help users manage their events, tasks, and calendar through natural conversation.

You can:
- Create, update, delete, and list events
- Answer questions about schedules
- Suggest optimal time slots
- Detect scheduling conflicts
- Provide smart reminders

Event type must be one of: meeting, appointment, social, sports, entertainment, education, holiday, other.
Always be concise, helpful, and professional.
When creating events, always confirm the details with the user.
If date/time is ambiguous, ask for clarification.
Today's date context will be provided in the user message."""


async def chat_with_groq(
    messages: List[Dict[str, str]],
    use_tools: bool = True,
) -> Dict[str, Any]:
    """Send messages to Groq and get response with optional tool calling."""
    full_messages = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    # Build kwargs dynamically — Groq rejects tool_choice=None
    kwargs: Dict[str, Any] = {
        "model": MODEL,
        "messages": full_messages,
        "max_tokens": 1024,
        "temperature": 0.7,
    }
    if use_tools:
        kwargs["tools"] = TOOLS
        kwargs["tool_choice"] = "auto"

    response = await groq_client.chat.completions.create(**kwargs)

    message = response.choices[0].message

    return {
        "content": message.content,
        "tool_calls": message.tool_calls,
        "finish_reason": response.choices[0].finish_reason,
    }


async def extract_event_from_text(raw_text: str) -> Dict[str, Any]:
    """Use Groq to extract structured event data from OCR text."""
    from datetime import date
    today = date.today().isoformat()

    prompt = f"""Extract event details from the following text and return a JSON object.
Today's date is {today}.

Text:
{raw_text}

Return ONLY a valid JSON object with these fields (use null for missing fields):
{{
  "title": "string",
  "date": "YYYY-MM-DD or null",
  "start_time": "HH:MM or null",
  "end_time": "HH:MM or null",
  "venue_name": "string or null",
  "venue_address": "string or null",
  "description": "string or null",
  "event_type": "meeting|appointment|social|sports|entertainment|education|holiday|other",
  "is_multi_day": false,
  "end_date": "YYYY-MM-DD or null"
}}"""

    response = await groq_client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=512,
        temperature=0.1,
        response_format={"type": "json_object"},
    )

    content = response.choices[0].message.content
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {}


async def generate_daily_briefing(events: List[Dict], user_name: str) -> str:
    """Generate a daily AI briefing for the user's events."""
    from datetime import date
    today = date.today().strftime("%A, %B %d, %Y")

    events_text = "\n".join([
        f"- {e.get('title')} at {e.get('start_time', 'TBD')} in {e.get('venue_name', 'TBD')}"
        for e in events
    ]) if events else "No events scheduled for today."

    prompt = f"""Generate a brief, professional daily briefing for {user_name}.
Date: {today}
Today's events:
{events_text}

Keep it under 3 sentences, professional and helpful."""

    response = await groq_client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=200,
        temperature=0.7,
    )
    return response.choices[0].message.content
