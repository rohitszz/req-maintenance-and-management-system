"""User models — hand-mirrored by User in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, EmailStr, Field

ROLES = ("employee", "maintenance_staff", "admin")


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    role: str = Field(pattern="^(employee|maintenance_staff|admin)$")
    department: str = Field(default="General", max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    role: str
    department: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
