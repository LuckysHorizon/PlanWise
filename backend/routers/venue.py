from fastapi import APIRouter, Depends, Query, HTTPException
from middleware.auth import get_current_user
from services import maps_service
from typing import Optional

router = APIRouter(prefix="/api/v1/venue", tags=["venue"])


@router.get("/details")
async def get_venue_details(
    name: str = Query(..., description="Venue name"),
    address: Optional[str] = Query(None, description="Venue address"),
    current_user: dict = Depends(get_current_user),
):
    """Fetch venue details from Google Places API."""
    result = await maps_service.get_venue_details(name, address)
    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/travel")
async def get_travel_info(
    origin: str = Query(..., description="Origin address"),
    destination: str = Query(..., description="Destination address"),
    arrival_time: Optional[int] = Query(None, description="Arrival time as Unix timestamp"),
    current_user: dict = Depends(get_current_user),
):
    """Calculate travel time and distance with real-time traffic."""
    result = await maps_service.get_travel_info(origin, destination, arrival_time)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departure-suggestion")
async def get_departure_suggestion(
    origin: str = Query(...),
    destination: str = Query(...),
    event_time: str = Query(..., description="Event start time as ISO datetime string"),
    current_user: dict = Depends(get_current_user),
):
    """Suggest ideal departure time considering travel + preparation buffer."""
    from datetime import datetime, timedelta, timezone
    import math

    # Parse event time
    try:
        event_dt = datetime.fromisoformat(event_time)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid event_time format. Use ISO datetime.")

    # Get travel info
    travel = await maps_service.get_travel_info(origin, destination)
    if travel.get("error"):
        raise HTTPException(status_code=400, detail=travel["error"])

    duration_seconds = travel.get("duration_seconds", 1800)
    # Add 15 minute buffer
    buffer_seconds = 900
    total_seconds = duration_seconds + buffer_seconds

    departure_dt = event_dt - timedelta(seconds=total_seconds)

    return {
        "event_time": event_time,
        "travel_duration_text": travel.get("duration_text"),
        "suggested_departure": departure_dt.isoformat(),
        "suggested_departure_text": departure_dt.strftime("%I:%M %p"),
        "distance_text": travel.get("distance_text"),
        "buffer_minutes": 15,
    }
