from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import connect_db, disconnect_db
from config import get_settings
from routers import auth, events, chat, upload, calendar, venue, notifications

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await disconnect_db()


app = FastAPI(
    title="PlanWise API",
    description="AI-Powered Autonomous Task & Event Management System",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(chat.router)
app.include_router(upload.router)
app.include_router(calendar.router)
app.include_router(venue.router)
app.include_router(notifications.router)


@app.get("/")
async def root():
    return {"status": "ok", "app": "PlanWise API", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
