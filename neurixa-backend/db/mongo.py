from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from config.settings import settings

client = None
db = None

async def connect_to_mongo():
    global client, db
    try:
        real_client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=2000)
        await real_client.admin.command('ping')
        client = real_client
        db = client[settings.MONGODB_DB_NAME]
        print("MongoDB connected successfully")
    except Exception as e:
        print(f"MongoDB connection to {settings.MONGODB_URI} failed ({e}). Falling back to local in-memory database.")
        from mongomock_motor import AsyncMongoMockClient
        client = AsyncMongoMockClient()
        db = client[settings.MONGODB_DB_NAME]

async def close_mongo_connection():
    global client
    if client:
        client.close()
        print("MongoDB connection closed")

def get_database() -> AsyncIOMotorDatabase:
    return db
