from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    MONGODB_URI: str
    DB_NAME: str = "planwise"

    GROQ_API_KEY: str

    CLERK_SECRET_KEY: str
    CLERK_PUBLISHABLE_KEY: str

    GOOGLE_MAPS_API_KEY: str
    GOOGLE_CLIENT_ID: str
    GOOGLE_CLIENT_SECRET: str
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/v1/calendar/callback"

    FIREBASE_PROJECT_ID: str
    FIREBASE_API_KEY: str
    FIREBASE_MESSAGING_SENDER_ID: str
    FIREBASE_APP_ID: str

    ENCRYPTION_KEY: str = "planwise-secret-encryption-key-32ch"
    FRONTEND_URL: str = "http://localhost:5173"

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
