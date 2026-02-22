import httpx
from typing import Dict, Any, Optional
from config import get_settings

settings = get_settings()
MAPS_API_KEY = settings.GOOGLE_MAPS_API_KEY

DIRECTIONS_URL = "https://maps.googleapis.com/maps/api/directions/json"
DISTANCE_MATRIX_URL = "https://maps.googleapis.com/maps/api/distancematrix/json"
PLACES_URL = "https://maps.googleapis.com/maps/api/place/findplacefromtext/json"
PLACE_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"
PLACE_TEXTSEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"


async def get_venue_details(venue_name: str, address: Optional[str] = None) -> Dict[str, Any]:
    """Fetch venue details from Google Places API."""
    query = f"{venue_name} {address}" if address else venue_name
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            PLACE_TEXTSEARCH_URL,
            params={"query": query, "key": MAPS_API_KEY},
        )
        data = resp.json()

    if data.get("status") != "OK" or not data.get("results"):
        return {"error": "Venue not found", "name": venue_name}

    place = data["results"][0]
    place_id = place.get("place_id")

    # Fetch detailed info
    async with httpx.AsyncClient() as client:
        detail_resp = await client.get(
            PLACE_DETAILS_URL,
            params={
                "place_id": place_id,
                "fields": "name,formatted_address,geometry,rating,user_ratings_total,opening_hours,formatted_phone_number,website,reviews",
                "key": MAPS_API_KEY,
            },
        )
        detail_data = detail_resp.json()

    result = detail_data.get("result", {})
    geometry = result.get("geometry", {}).get("location", {})

    return {
        "name": result.get("name", venue_name),
        "address": result.get("formatted_address"),
        "latitude": geometry.get("lat"),
        "longitude": geometry.get("lng"),
        "rating": result.get("rating"),
        "total_ratings": result.get("user_ratings_total"),
        "phone": result.get("formatted_phone_number"),
        "website": result.get("website"),
        "opening_hours": result.get("opening_hours", {}).get("weekday_text", []),
        "reviews": [
            {
                "author": r.get("author_name"),
                "rating": r.get("rating"),
                "text": r.get("text", "")[:200],
            }
            for r in result.get("reviews", [])[:3]
        ],
        "maps_url": f"https://www.google.com/maps/place/?q=place_id:{place_id}",
        "place_id": place_id,
    }


async def get_travel_info(
    origin: str,
    destination: str,
    arrival_time: Optional[int] = None,  # Unix timestamp
) -> Dict[str, Any]:
    """Calculate travel time and distance using Google Distance Matrix."""
    params = {
        "origins": origin,
        "destinations": destination,
        "mode": "driving",
        "key": MAPS_API_KEY,
        "traffic_model": "best_guess",
        "departure_time": "now",
    }
    if arrival_time:
        params["arrival_time"] = arrival_time

    async with httpx.AsyncClient() as client:
        resp = await client.get(DISTANCE_MATRIX_URL, params=params)
        data = resp.json()

    if data.get("status") != "OK":
        return {"error": "Could not calculate travel time"}

    row = data.get("rows", [{}])[0]
    element = row.get("elements", [{}])[0]

    if element.get("status") != "OK":
        return {"error": "Route not found"}

    duration = element.get("duration_in_traffic") or element.get("duration", {})
    distance = element.get("distance", {})

    return {
        "distance_text": distance.get("text"),
        "distance_meters": distance.get("value"),
        "duration_text": duration.get("text"),
        "duration_seconds": duration.get("value"),
        "destination_name": data.get("destination_addresses", [""])[0],
        "origin_name": data.get("origin_addresses", [""])[0],
    }
