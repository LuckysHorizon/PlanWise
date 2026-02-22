from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from database import get_db
from middleware.auth import get_current_user
from services import ocr_service, groq_service, calendar_service
from datetime import datetime

router = APIRouter(prefix="/api/v1/upload", tags=["upload"])

ALLOWED_TYPES = {
    "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"
}
MAX_SIZE_MB = 10


@router.post("/invitation")
async def upload_invitation(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Upload an invitation image/PDF, extract event details, and optionally create event."""
    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Allowed: JPG, PNG, PDF"
        )

    # Read file bytes
    file_bytes = await file.read()
    if len(file_bytes) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File too large. Max {MAX_SIZE_MB}MB")

    # Extract text via OCR
    raw_text = await ocr_service.extract_text(file_bytes, file.content_type)
    if not raw_text or len(raw_text.strip()) < 10:
        raise HTTPException(status_code=422, detail="Could not extract readable text from the file")

    # Use Groq to extract structured event data
    extracted = await groq_service.extract_event_from_text(raw_text)
    if not extracted or not extracted.get("title"):
        raise HTTPException(status_code=422, detail="Could not identify event details from the file")

    return {
        "raw_text": raw_text[:500],  # Preview only
        "extracted": extracted,
        "filename": file.filename,
        "file_type": file.content_type,
    }


@router.post("/confirm")
async def confirm_upload_event(
    event_data: dict,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Confirm and save the extracted event data."""
    user_id = current_user["clerk_user_id"]
    now = datetime.utcnow()

    event_doc = {
        "title": event_data.get("title", "Untitled Event"),
        "description": event_data.get("description"),
        "event_type": event_data.get("event_type", "other"),
        "date": event_data.get("date"),
        "start_time": event_data.get("start_time"),
        "end_time": event_data.get("end_time"),
        "venue_name": event_data.get("venue_name"),
        "venue_address": event_data.get("venue_address"),
        "latitude": event_data.get("latitude"),
        "longitude": event_data.get("longitude"),
        "is_multi_day": event_data.get("is_multi_day", False),
        "end_date": event_data.get("end_date"),
        "user_id": user_id,
        "status": "upcoming",
        "google_event_id": None,
        "created_at": now,
        "updated_at": now,
    }

    result = await db.events.insert_one(event_doc)
    event_doc["_id"] = str(result.inserted_id)

    # Sync to Google Calendar if connected
    user = await db.users.find_one({"clerk_user_id": user_id})
    if user and user.get("google_calendar_connected") and user.get("google_access_token"):
        google_event_id = await calendar_service.create_google_event(
            user["google_access_token"],
            user.get("google_refresh_token"),
            event_data,
        )
        if google_event_id:
            await db.events.update_one(
                {"_id": result.inserted_id},
                {"$set": {"google_event_id": google_event_id}},
            )
            event_doc["google_event_id"] = google_event_id

    return {"success": True, "event": event_doc}
