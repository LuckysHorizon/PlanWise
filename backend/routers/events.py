from fastapi import APIRouter, Depends, HTTPException, Query
from database import get_db
from middleware.auth import get_current_user
from models.event import EventCreate, EventUpdate, EventResponse, ConflictInfo
from bson import ObjectId
from datetime import datetime
from typing import Optional, List
from services import calendar_service

router = APIRouter(prefix="/api/v1/events", tags=["events"])


def _serialize_event(event: dict) -> dict:
    event["_id"] = str(event["_id"])
    return event


async def _detect_conflicts(db, user_id: str, date: str, start_time: Optional[str], end_time: Optional[str], exclude_id: str = None) -> List[ConflictInfo]:
    """Detect scheduling conflicts for a given date/time."""
    if not start_time:
        return []
    query = {"user_id": user_id, "date": date, "start_time": {"$ne": None}}
    if exclude_id:
        query["_id"] = {"$ne": ObjectId(exclude_id)}

    conflicts = []
    async for ev in db.events.find(query):
        ev_start = ev.get("start_time")
        ev_end = ev.get("end_time") or ev_start
        my_end = end_time or start_time
        # Simple overlap check
        if ev_start < my_end and start_time < ev_end:
            conflicts.append(ConflictInfo(
                conflicting_event_id=str(ev["_id"]),
                conflicting_event_title=ev.get("title", ""),
                conflicting_date=date,
                conflicting_start_time=ev_start,
                conflicting_end_time=ev.get("end_time"),
            ))
    return conflicts


@router.post("", response_model=dict)
async def create_event(
    event: EventCreate,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    now = datetime.utcnow()

    event_doc = {
        **event.model_dump(),
        "user_id": user_id,
        "status": "upcoming",
        "google_event_id": None,
        "created_at": now,
        "updated_at": now,
    }

    result = await db.events.insert_one(event_doc)
    event_doc["_id"] = str(result.inserted_id)

    # Detect conflicts
    conflicts = await _detect_conflicts(
        db, user_id, event.date, event.start_time, event.end_time,
        exclude_id=str(result.inserted_id)
    )

    # Google Calendar sync if connected
    user = await db.users.find_one({"clerk_user_id": user_id})
    if user and user.get("google_calendar_connected") and user.get("google_access_token"):
        google_event_id = await calendar_service.create_google_event(
            user["google_access_token"],
            user.get("google_refresh_token"),
            event.model_dump(),
        )
        if google_event_id:
            await db.events.update_one(
                {"_id": result.inserted_id},
                {"$set": {"google_event_id": google_event_id}},
            )
            event_doc["google_event_id"] = google_event_id

    event_doc["conflicts"] = [c.model_dump() for c in conflicts]
    return event_doc


@router.get("", response_model=List[dict])
async def list_events(
    date: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    query = {"user_id": user_id}

    if date:
        query["date"] = date
    elif date_from or date_to:
        date_filter = {}
        if date_from:
            date_filter["$gte"] = date_from
        if date_to:
            date_filter["$lte"] = date_to
        query["date"] = date_filter
    if status:
        query["status"] = status

    events = []
    async for ev in db.events.find(query).sort("date", 1).sort("start_time", 1):
        events.append(_serialize_event(ev))
    return events


@router.get("/today", response_model=List[dict])
async def get_today_events(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    today = datetime.utcnow().date().isoformat()
    events = []
    async for ev in db.events.find({"user_id": user_id, "date": today}).sort("start_time", 1):
        events.append(_serialize_event(ev))
    return events


@router.get("/upcoming", response_model=List[dict])
async def get_upcoming_events(
    limit: int = Query(5, le=20),
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = current_user["clerk_user_id"]
    today = datetime.utcnow().date().isoformat()
    events = []
    async for ev in db.events.find(
        {"user_id": user_id, "date": {"$gte": today}, "status": "upcoming"}
    ).sort("date", 1).limit(limit):
        events.append(_serialize_event(ev))
    return events


@router.get("/{event_id}", response_model=dict)
async def get_event(
    event_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if not ObjectId.is_valid(event_id):
        raise HTTPException(status_code=400, detail="Invalid event ID")
    ev = await db.events.find_one(
        {"_id": ObjectId(event_id), "user_id": current_user["clerk_user_id"]}
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    return _serialize_event(ev)


@router.put("/{event_id}", response_model=dict)
async def update_event(
    event_id: str,
    update: EventUpdate,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if not ObjectId.is_valid(event_id):
        raise HTTPException(status_code=400, detail="Invalid event ID")
    user_id = current_user["clerk_user_id"]

    ev = await db.events.find_one({"_id": ObjectId(event_id), "user_id": user_id})
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    await db.events.update_one({"_id": ObjectId(event_id)}, {"$set": update_data})

    # Sync to Google Calendar
    if ev.get("google_event_id"):
        user = await db.users.find_one({"clerk_user_id": user_id})
        if user and user.get("google_access_token"):
            await calendar_service.update_google_event(
                user["google_access_token"],
                user.get("google_refresh_token"),
                ev["google_event_id"],
                update_data,
            )

    updated = await db.events.find_one({"_id": ObjectId(event_id)})
    return _serialize_event(updated)


@router.delete("/{event_id}")
async def delete_event(
    event_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if not ObjectId.is_valid(event_id):
        raise HTTPException(status_code=400, detail="Invalid event ID")
    user_id = current_user["clerk_user_id"]

    ev = await db.events.find_one({"_id": ObjectId(event_id), "user_id": user_id})
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    # Delete from Google Calendar
    if ev.get("google_event_id"):
        user = await db.users.find_one({"clerk_user_id": user_id})
        if user and user.get("google_access_token"):
            await calendar_service.delete_google_event(
                user["google_access_token"],
                user.get("google_refresh_token"),
                ev["google_event_id"],
            )

    await db.events.delete_one({"_id": ObjectId(event_id)})
    return {"success": True, "deleted_id": event_id}
