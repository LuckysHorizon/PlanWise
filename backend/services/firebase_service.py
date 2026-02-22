import httpx
from typing import Optional, Dict, Any
from config import get_settings

settings = get_settings()

FCM_URL = "https://fcm.googleapis.com/v1/projects/{project_id}/messages:send"
FCM_LEGACY_URL = "https://fcm.googleapis.com/fcm/send"


async def send_push_notification(
    fcm_token: str,
    title: str,
    body: str,
    data: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """Send push notification via Firebase Cloud Messaging (legacy API)."""
    try:
        async with httpx.AsyncClient() as client:
            payload = {
                "to": fcm_token,
                "notification": {
                    "title": title,
                    "body": body,
                    "icon": "/icons/icon-192x192.png",
                    "click_action": settings.FRONTEND_URL,
                },
                "data": data or {},
            }
            resp = await client.post(
                FCM_LEGACY_URL,
                json=payload,
                headers={
                    "Authorization": f"key={settings.FIREBASE_API_KEY}",
                    "Content-Type": "application/json",
                },
            )
            result = resp.json()
            if result.get("success") == 1:
                return {"success": True, "message_id": result.get("results", [{}])[0].get("message_id")}
            else:
                return {"success": False, "error": result.get("results", [{}])[0].get("error")}
    except Exception as e:
        return {"success": False, "error": str(e)}


async def send_event_reminder(
    fcm_token: str,
    event_title: str,
    event_time: str,
    event_id: str,
    reminder_type: str = "1_hour",
) -> Dict[str, Any]:
    """Send event reminder notification."""
    if reminder_type == "1_day":
        body = f"Tomorrow: {event_title} at {event_time}"
    elif reminder_type == "1_hour":
        body = f"Starting in 1 hour: {event_title} at {event_time}"
    elif reminder_type == "departure":
        body = f"Time to leave for {event_title} — considering current traffic"
    else:
        body = f"Reminder: {event_title} at {event_time}"

    return await send_push_notification(
        fcm_token=fcm_token,
        title="PlanWise Reminder",
        body=body,
        data={"event_id": event_id, "type": reminder_type},
    )


async def send_conflict_alert(
    fcm_token: str,
    event1_title: str,
    event2_title: str,
) -> Dict[str, Any]:
    """Send scheduling conflict notification."""
    return await send_push_notification(
        fcm_token=fcm_token,
        title="Schedule Conflict Detected",
        body=f'"{event1_title}" overlaps with "{event2_title}"',
        data={"type": "conflict"},
    )
