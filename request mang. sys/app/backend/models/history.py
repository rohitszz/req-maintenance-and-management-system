"""Maintenance history audit entries — hand-mirrored in frontend/src/lib/types.ts."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class HistoryEntryOut(BaseModel):
    id: str
    request_id: str
    request_code: str = ""
    request_title: str = ""
    updated_by: str
    updated_by_name: str = ""
    old_status: Optional[str] = None
    new_status: str
    remarks: str = ""
    created_at: datetime
