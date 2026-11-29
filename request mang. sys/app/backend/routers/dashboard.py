"""Dashboard statistics endpoint."""

from fastapi import APIRouter, Depends

from lib.auth import get_current_user
from lib.db import db
from lib.serialize import now
from models.dashboard import DashboardStats
from models.maintenance import OPEN_STATUSES, PRIORITIES, STATUSES
from routers.requests import hydrate_requests

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard/stats", response_model=DashboardStats)
async def dashboard_stats(_user: dict = Depends(get_current_user)):
    col = db.maintenance_requests
    counts = {s: await col.count_documents({"status": s}) for s in STATUSES}
    total = await col.count_documents({})
    high_priority = await col.count_documents({"priority": "high", "status": {"$in": list(OPEN_STATUSES)}})
    priority_open = {
        p: await col.count_documents({"priority": p, "status": {"$in": list(OPEN_STATUSES)}})
        for p in PRIORITIES
    }
    recent_docs = await col.find().sort("created_at", -1).to_list(6)
    return DashboardStats(
        total=total,
        pending=counts["pending"],
        assigned=counts["assigned"],
        in_progress=counts["in_progress"],
        completed=counts["completed"],
        cancelled=counts["cancelled"],
        high_priority=high_priority,
        priority_open=priority_open,
        recent_requests=await hydrate_requests(recent_docs),
        generated_at=now(),
    )
