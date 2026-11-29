"""Dashboard aggregate models — hand-mirrored in frontend/src/lib/types.ts."""

from datetime import datetime
from typing import List

from pydantic import BaseModel

from models.maintenance import MaintenanceRequestOut


class DashboardStats(BaseModel):
    total: int
    pending: int
    assigned: int
    in_progress: int
    completed: int
    cancelled: int
    high_priority: int
    priority_open: dict
    recent_requests: List[MaintenanceRequestOut]
    generated_at: datetime
