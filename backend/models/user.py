from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from bson import ObjectId


class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, schema):
        schema.update(type="string")
        return schema


class UserModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    clerk_user_id: str
    email: str
    name: str
    google_calendar_connected: bool = False
    google_access_token: Optional[str] = None   # encrypted
    google_refresh_token: Optional[str] = None  # encrypted
    google_token_expiry: Optional[datetime] = None
    firebase_token: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True


class UserCreate(BaseModel):
    clerk_user_id: str
    email: str
    name: str


class UserUpdate(BaseModel):
    firebase_token: Optional[str] = None
    google_calendar_connected: Optional[bool] = None


# Alias for backward-compat imports
User = UserModel
