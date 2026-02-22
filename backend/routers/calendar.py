from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from database import get_db
from middleware.auth import get_current_user
from services import calendar_service
from config import get_settings
from datetime import datetime

router = APIRouter(prefix="/api/v1/calendar", tags=["calendar"])
settings = get_settings()


@router.get("/auth-url")
async def get_calendar_auth_url(
    current_user: dict = Depends(get_current_user),
):
    """Generate Google Calendar OAuth URL."""
    state = current_user["clerk_user_id"]
    auth_url = calendar_service.get_auth_url(state=state)
    return {"auth_url": auth_url}


@router.get("/callback")
async def calendar_callback(
    code: str,
    state: str = "",  # clerk_user_id passed as state
    db=Depends(get_db),
):
    """Handle Google OAuth callback, store tokens, redirect to frontend."""
    if not code:
        raise HTTPException(status_code=400, detail="Authorization code missing")

    tokens = calendar_service.exchange_code_for_tokens(code)

    if not tokens.get("access_token"):
        raise HTTPException(status_code=400, detail="Failed to exchange authorization code")

    # Store encrypted tokens in DB
    expiry = None
    if tokens.get("expiry"):
        try:
            expiry = datetime.fromisoformat(tokens["expiry"])
        except Exception:
            pass

    await db.users.update_one(
        {"clerk_user_id": state},
        {
            "$set": {
                "google_calendar_connected": True,
                "google_access_token": tokens["access_token"],
                "google_refresh_token": tokens.get("refresh_token"),
                "google_token_expiry": expiry,
                "updated_at": datetime.utcnow(),
            }
        },
    )

    # Redirect to frontend settings page
    frontend_url = settings.FRONTEND_URL
    return RedirectResponse(url=f"{frontend_url}/settings?calendar_connected=true")


@router.get("/status")
async def get_calendar_status(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Check if user has connected Google Calendar."""
    user = await db.users.find_one({"clerk_user_id": current_user["clerk_user_id"]})
    if not user:
        return {"connected": False}
    return {
        "connected": user.get("google_calendar_connected", False),
        "token_expiry": user.get("google_token_expiry"),
    }


@router.post("/disconnect")
async def disconnect_calendar(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Disconnect Google Calendar."""
    await db.users.update_one(
        {"clerk_user_id": current_user["clerk_user_id"]},
        {
            "$set": {
                "google_calendar_connected": False,
                "google_access_token": None,
                "google_refresh_token": None,
                "google_token_expiry": None,
                "updated_at": datetime.utcnow(),
            }
        },
    )
    return {"success": True}
