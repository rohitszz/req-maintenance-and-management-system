"""Auth primitives — bcrypt hashing, JWT issue/verify, current-user dependency.

The JWT rides an httpOnly cookie (`dtl_session`); tokens are never returned in JSON.
The principal is always rebuilt from the DB on each request, so a role change or
deleted account takes effect immediately (no stale baked claims for privileged work).
"""

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from dotenv import load_dotenv
from fastapi import HTTPException, Request, Response
from passlib.context import CryptContext

from lib.db import db

load_dotenv(Path(__file__).parent.parent / ".env")

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-only-insecure-secret")
JWT_ALGORITHM = "HS256"
JWT_TTL_HOURS = 24 * 7
COOKIE_NAME = "dtl_session"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)


def create_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(hours=JWT_TTL_HOURS)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        return None
    sub = payload.get("sub")
    return str(sub) if sub else None


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        samesite="lax",
        max_age=JWT_TTL_HOURS * 3600,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


async def get_current_user(request: Request) -> dict:
    """FastAPI dependency: build the principal from the verified cookie. 401 when absent/invalid."""
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    user_id = decode_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Session expired — sign in again")
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=401, detail="Account no longer exists")
    return user
