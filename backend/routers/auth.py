from fastapi import APIRouter, Depends, HTTPException
from database import get_db
from middleware.auth import get_current_user
from models.user import UserCreate, UserUpdate
from datetime import datetime

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/sync")
async def sync_user(current_user: dict = Depends(get_current_user), db=Depends(get_db)):
    """Sync Clerk user to MongoDB on first login."""
    clerk_user_id = current_user["clerk_user_id"]

    existing = await db.users.find_one({"clerk_user_id": clerk_user_id})
    if existing:
        existing["_id"] = str(existing["_id"])
        return {"user": existing, "is_new": False}

    # Create new user
    user_doc = {
        "clerk_user_id": clerk_user_id,
        "email": current_user.get("email", ""),
        "name": current_user.get("name", ""),
        "google_calendar_connected": False,
        "google_access_token": None,
        "google_refresh_token": None,
        "firebase_token": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = str(result.inserted_id)
    return {"user": user_doc, "is_new": True}


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user), db=Depends(get_db)):
    """Get current user profile."""
    clerk_user_id = current_user["clerk_user_id"]
    user = await db.users.find_one({"clerk_user_id": clerk_user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["_id"] = str(user["_id"])
    # Never expose tokens to frontend
    user.pop("google_access_token", None)
    user.pop("google_refresh_token", None)
    return user


@router.patch("/me")
async def update_me(
    update: UserUpdate,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Update user profile (firebase token, etc.)."""
    clerk_user_id = current_user["clerk_user_id"]
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    await db.users.update_one(
        {"clerk_user_id": clerk_user_id}, {"$set": update_data}
    )
    return {"success": True}
