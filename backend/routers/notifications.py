from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from middleware.auth import get_current_user
from services import firebase_service
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/v1/notifications", tags=["notifications"])


class RegisterTokenRequest(BaseModel):
    fcm_token: str


class SendNotificationRequest(BaseModel):
    title: str
    body: str
    data: Optional[dict] = None


class ReminderRequest(BaseModel):
    event_id: str
    reminder_type: str = "1_hour"  # "1_day", "1_hour", "departure"


@router.post("/register")
async def register_fcm_token(
    request: RegisterTokenRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Register/update FCM push notification token for user device."""
    from datetime import datetime
    await db.users.update_one(
        {"clerk_user_id": current_user["clerk_user_id"]},
        {"$set": {"firebase_token": request.fcm_token, "updated_at": datetime.utcnow()}},
    )
    return {"success": True}


@router.post("/send")
async def send_notification(
    request: SendNotificationRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Send push notification to current user's device."""
    user = await db.users.find_one({"clerk_user_id": current_user["clerk_user_id"]})
    if not user or not user.get("firebase_token"):
        raise HTTPException(status_code=400, detail="No FCM token registered")

    result = await firebase_service.send_push_notification(
        fcm_token=user["firebase_token"],
        title=request.title,
        body=request.body,
        data=request.data,
    )
    if not result.get("success"):
        raise HTTPException(status_code=500, detail=result.get("error", "Notification failed"))
    return result


@router.post("/send-reminder")
async def send_event_reminder(
    request: ReminderRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Send a reminder for a specific event."""
    from bson import ObjectId
    user_id = current_user["clerk_user_id"]
    user = await db.users.find_one({"clerk_user_id": user_id})
    if not user or not user.get("firebase_token"):
        raise HTTPException(status_code=400, detail="No FCM token registered")

    if not ObjectId.is_valid(request.event_id):
        raise HTTPException(status_code=400, detail="Invalid event ID")

    event = await db.events.find_one({"_id": ObjectId(request.event_id), "user_id": user_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    result = await firebase_service.send_event_reminder(
        fcm_token=user["firebase_token"],
        event_title=event.get("title", "Event"),
        event_time=event.get("start_time", ""),
        event_id=str(event["_id"]),
        reminder_type=request.reminder_type,
    )
    return result
