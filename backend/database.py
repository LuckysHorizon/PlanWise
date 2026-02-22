from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from config import get_settings

settings = get_settings()

client: AsyncIOMotorClient = None
db: AsyncIOMotorDatabase = None


async def connect_db():
    global client, db
    client = AsyncIOMotorClient(
        settings.MONGODB_URI,
        tlsAllowInvalidCertificates=True,
        serverSelectionTimeoutMS=15000,
        connectTimeoutMS=15000,
    )
    db = client[settings.DB_NAME]
    # Create indexes - wrapped in try so startup doesn't fail on network issues
    try:
        await db.users.create_index("clerk_user_id", unique=True)
        await db.users.create_index("email")
        await db.events.create_index("user_id")
        await db.events.create_index([("user_id", 1), ("date", 1)])
        await db.conversations.create_index("user_id", unique=True)
        print(f"Connected to MongoDB: {settings.DB_NAME}")
    except Exception as e:
        print(f"[WARNING] MongoDB index creation failed (DB may be unavailable): {e}")


async def disconnect_db():
    global client
    if client:
        client.close()
        print("Disconnected from MongoDB")


def get_db() -> AsyncIOMotorDatabase:
    return db
