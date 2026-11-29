"""Maintenance request + timeline models — hand-mirrored in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field

PRIORITIES = ("low", "medium", "high")
STATUSES = ("pending", "assigned", "in_progress", "completed", "cancelled")
OPEN_STATUSES = ("pending", "assigned", "in_progress")


class RequestCreate(BaseModel):
    title: str = Field(min_length=5, max_length=140)
    description: str = Field(min_length=10, max_length=4000)
    location: str = Field(min_length=2, max_length=160)
    equipment: str = Field(default="General", max_length=120)
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")


class RequestEditIn(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=140)
    description: Optional[str] = Field(default=None, min_length=10, max_length=4000)
    location: Optional[str] = Field(default=None, min_length=2, max_length=160)
    equipment: Optional[str] = Field(default=None, max_length=120)
    priority: Optional[str] = Field(default=None, pattern="^(low|medium|high)$")


class AssignIn(BaseModel):
    assigned_to: str


class StatusIn(BaseModel):
    status: str = Field(pattern="^(assigned|in_progress|completed|cancelled)$")
    remarks: str = Field(default="", max_length=1000)


class RemarkIn(BaseModel):
    remarks: str = Field(min_length=2, max_length=1000)


class CancelIn(BaseModel):
    remarks: str = Field(default="", max_length=1000)

class MaintenanceRequestOut(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request_code: str
    title: str
    description: str
    location: str
    equipment: str
    priority: str
    status: str
    created_by: str
    created_by_name: str = ""
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None


class RequestUpdateOut(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request_id: str
    updated_by: str
    updated_by_name: str = ""
    old_status: Optional[str] = None
    new_status: str
    remarks: str = ""
    created_at: datetime
