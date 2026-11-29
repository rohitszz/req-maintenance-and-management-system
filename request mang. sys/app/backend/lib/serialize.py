"""Shared Mongo → Pydantic hydration helpers used by the routers and seed.py."""

import re
import uuid
from datetime import datetime, timezone
from typing import Iterable, List, Optional

from pymongo import ReturnDocument

from lib.db import db
from lib.permissions import not_found
from models.maintenance import MaintenanceRequestOut


def now() -> datetime:
    return datetime.now(timezone.utc)


def aware(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalise naive BSON datetimes to UTC-aware on read (TEMPLATE §4)."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


async def next_request_code() -> str:
    doc = await db.counters.find_one_and_update(
        {"_id": "request_code"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return f"REQ-{now().year}-{doc['seq']:04d}"


async def name_map(ids: Iterable[Optional[str]]) -> dict:
    ids = [i for i in set(ids) if i]
    if not ids:
        return {}
    docs = await db.users.find({"id": {"$in": ids}}, {"id": 1, "name": 1}).to_list(500)
    return {d["id"]: d["name"] for d in docs}


async def hydrate_requests(docs: list[dict]) -> List[MaintenanceRequestOut]:
    names = await name_map([d.get("created_by") for d in docs] + [d.get("assigned_to") for d in docs])
    out: List[MaintenanceRequestOut] = []
    for d in docs:
        d["created_at"] = aware(d.get("created_at"))
        d["updated_at"] = aware(d.get("updated_at"))
        d["completed_at"] = aware(d.get("completed_at"))
        d["created_by_name"] = names.get(d.get("created_by"), "")
        d["assigned_to_name"] = names.get(d.get("assigned_to")) if d.get("assigned_to") else None
        out.append(MaintenanceRequestOut(**d))
    return out


async def get_request_or_404(request_id: str) -> dict:
    doc = await db.maintenance_requests.find_one({"id": request_id})
    if not doc:
        not_found()
    return doc


async def log_update(request_id: str, user: dict, old_status: Optional[str], new_status: str, remarks: str) -> dict:
    entry = {
        "id": str(uuid.uuid4()),
        "request_id": request_id,
        "updated_by": user["id"],
        "old_status": old_status,
        "new_status": new_status,
        "remarks": remarks,
        "created_at": now(),
    }
    await db.request_updates.insert_one(entry)
    return entry


def escape_regex(q: str) -> str:
    return {"$regex": re.escape(q), "$options": "i"}
