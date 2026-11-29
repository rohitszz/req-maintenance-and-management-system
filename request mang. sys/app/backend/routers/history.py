"""Maintenance history — chronological audit trail across all requests."""

from typing import List

from fastapi import APIRouter, Depends, Query

from lib.auth import get_current_user
from lib.db import db
from lib.serialize import aware, name_map
from models.history import HistoryEntryOut

router = APIRouter(tags=["history"])


@router.get("/history", response_model=List[HistoryEntryOut])
async def history(_user: dict = Depends(get_current_user), limit: int = Query(default=100, le=300)):
    docs = await db.request_updates.find().sort("created_at", -1).to_list(limit)
    names = await name_map([d.get("updated_by") for d in docs])
    req_docs = await db.maintenance_requests.find(
        {"id": {"$in": [d["request_id"] for d in docs]}}, {"id": 1, "request_code": 1, "title": 1}
    ).to_list(1000)
    rmap = {r["id"]: r for r in req_docs}
    return [
        HistoryEntryOut(
            **{
                **d,
                "created_at": aware(d.get("created_at")),
                "updated_by_name": names.get(d.get("updated_by"), ""),
                "request_code": rmap.get(d["request_id"], {}).get("request_code", ""),
                "request_title": rmap.get(d["request_id"], {}).get("title", ""),
            }
        )
        for d in docs
    ]
