from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from typing import Dict, Any, Optional, List
from config import get_settings
import json

settings = get_settings()

SCOPES = [
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.events",
]

CLIENT_CONFIG = {
    "web": {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "redirect_uris": [settings.GOOGLE_REDIRECT_URI],
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
    }
}


def get_auth_url(state: str = "") -> str:
    """Generate Google OAuth2 authorization URL for Calendar access."""
    flow = Flow.from_client_config(CLIENT_CONFIG, scopes=SCOPES)
    flow.redirect_uri = settings.GOOGLE_REDIRECT_URI
    auth_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
        state=state,
    )
    return auth_url


def exchange_code_for_tokens(code: str) -> Dict[str, Any]:
    """Exchange authorization code for access and refresh tokens."""
    flow = Flow.from_client_config(CLIENT_CONFIG, scopes=SCOPES)
    flow.redirect_uri = settings.GOOGLE_REDIRECT_URI
    flow.fetch_token(code=code)
    credentials = flow.credentials
    return {
        "access_token": credentials.token,
        "refresh_token": credentials.refresh_token,
        "expiry": credentials.expiry.isoformat() if credentials.expiry else None,
    }


def _get_service(access_token: str, refresh_token: Optional[str] = None):
    """Build Google Calendar API service from tokens."""
    creds = Credentials(
        token=access_token,
        refresh_token=refresh_token,
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        token_uri="https://oauth2.googleapis.com/token",
    )
    return build("calendar", "v3", credentials=creds)


async def create_google_event(
    access_token: str,
    refresh_token: Optional[str],
    event_data: Dict[str, Any],
) -> Optional[str]:
    """Create an event in Google Calendar. Returns google_event_id."""
    try:
        service = _get_service(access_token, refresh_token)
        date = event_data.get("date", "")
        start_time = event_data.get("start_time")
        end_time = event_data.get("end_time")

        if start_time:
            start = {"dateTime": f"{date}T{start_time}:00", "timeZone": "UTC"}
            end = {"dateTime": f"{date}T{end_time or start_time}:00", "timeZone": "UTC"} if end_time else start
        else:
            start = {"date": date}
            end = {"date": event_data.get("end_date") or date}

        body = {
            "summary": event_data.get("title", ""),
            "description": event_data.get("description", ""),
            "location": event_data.get("venue_address") or event_data.get("venue_name", ""),
            "start": start,
            "end": end,
        }

        result = service.events().insert(calendarId="primary", body=body).execute()
        return result.get("id")
    except Exception as e:
        print(f"Google Calendar create error: {e}")
        return None


async def update_google_event(
    access_token: str,
    refresh_token: Optional[str],
    google_event_id: str,
    event_data: Dict[str, Any],
) -> bool:
    """Update an existing Google Calendar event."""
    try:
        service = _get_service(access_token, refresh_token)
        event = service.events().get(calendarId="primary", eventId=google_event_id).execute()

        if event_data.get("title"):
            event["summary"] = event_data["title"]
        if event_data.get("description"):
            event["description"] = event_data["description"]
        if event_data.get("venue_address"):
            event["location"] = event_data["venue_address"]

        date = event_data.get("date")
        start_time = event_data.get("start_time")
        if date and start_time:
            event["start"] = {"dateTime": f"{date}T{start_time}:00", "timeZone": "UTC"}
        elif date:
            event["start"] = {"date": date}

        service.events().update(calendarId="primary", eventId=google_event_id, body=event).execute()
        return True
    except Exception as e:
        print(f"Google Calendar update error: {e}")
        return False


async def delete_google_event(
    access_token: str,
    refresh_token: Optional[str],
    google_event_id: str,
) -> bool:
    """Delete a Google Calendar event."""
    try:
        service = _get_service(access_token, refresh_token)
        service.events().delete(calendarId="primary", eventId=google_event_id).execute()
        return True
    except Exception as e:
        print(f"Google Calendar delete error: {e}")
        return False
