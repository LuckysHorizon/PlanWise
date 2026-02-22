from datetime import datetime, date, time
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class EventStatus(str, Enum):
    UPCOMING = "upcoming"
    ONGOING = "ongoing"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class EventType(str, Enum):
    MEETING = "meeting"
    APPOINTMENT = "appointment"
    SOCIAL = "social"
    SPORTS = "sports"
    ENTERTAINMENT = "entertainment"
    EDUCATION = "education"
    HOLIDAY = "holiday"
    OTHER = "other"


class EventModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    user_id: str  # clerk_user_id
    title: str
    description: Optional[str] = None
    event_type: EventType = EventType.OTHER
    date: str  # ISO date string YYYY-MM-DD
    start_time: Optional[str] = None  # HH:MM
    end_time: Optional[str] = None    # HH:MM
    is_multi_day: bool = False
    end_date: Optional[str] = None    # for multi-day events
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    google_event_id: Optional[str] = None
    status: EventStatus = EventStatus.UPCOMING
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        use_enum_values = True


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    event_type: EventType = EventType.OTHER
    date: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    is_multi_day: bool = False
    end_date: Optional[str] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_type: Optional[EventType] = None
    date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    is_multi_day: Optional[bool] = None
    end_date: Optional[str] = None
    venue_name: Optional[str] = None
    venue_address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: Optional[EventStatus] = None


class ConflictInfo(BaseModel):
    conflicting_event_id: str
    conflicting_event_title: str
    conflicting_date: str
    conflicting_start_time: Optional[str]
    conflicting_end_time: Optional[str]


class EventResponse(EventModel):
    conflicts: List[ConflictInfo] = []
