"""User directory — used for the technician assignment dropdown."""

from typing import List, Optional

from fastapi import APIRouter, Depends

from lib.auth import get_current_user
from lib.db import db
from models.user import UserOut

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=List[UserOut])
async def list_users(role: Optional[str] = None, _user: dict = Depends(get_current_user)):
    flt = {"role": role} if role else {}
    docs = await db.users.find(flt, {"password_hash": 0}).sort("name", 1).to_list(500)
    return [UserOut(**d) for d in docs]
