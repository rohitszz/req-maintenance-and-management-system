import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://127.0.0.1:27017")
DB_NAME = os.environ.get("DB_NAME", "app")

client = AsyncIOMotorClient(MONGO_URL, serverSelectionTimeoutMS=5000)
db = client[DB_NAME]

INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "users": [
        IndexModel([("email", ASCENDING)], name="email_unique", unique=True),
        IndexModel([("role", ASCENDING)], name="role"),
    ],
    "maintenance_requests": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("request_code", ASCENDING)], name="request_code", unique=True),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
        IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created"),
        IndexModel([("priority", ASCENDING)], name="priority"),
        IndexModel([("assigned_to", ASCENDING)], name="assigned_to"),
        IndexModel([("created_by", ASCENDING)], name="created_by"),
    ],
    "request_updates": [
        IndexModel([("request_id", ASCENDING), ("created_at", ASCENDING)], name="request_timeline"),
        IndexModel([("created_at", DESCENDING)], name="created_desc"),
    ],
}


async def ensure_indexes() -> None:
    for collection_name, indexes in INDEXES.items():
        await db[collection_name].create_indexes(indexes)