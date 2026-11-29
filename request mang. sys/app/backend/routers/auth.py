"""Authentication routes — register / login / logout / me. All mounted under /api/auth."""

from fastapi import APIRouter, Depends, HTTPException, Response

from lib.auth import (
    clear_session_cookie,
    create_token,
    get_current_user,
    hash_password,
    set_session_cookie,
    verify_password,
)
from lib.db import db
from models.user import LoginIn, UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=201)
async def register(inp: UserCreate, response: Response):
    email = inp.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = UserOut(
        name=inp.name.strip(),
        email=email,
        role=inp.role,
        department=inp.department.strip() or "General",
    )
    doc = user.model_dump() | {"password_hash": hash_password(inp.password)}
    await db.users.insert_one(doc)
    set_session_cookie(response, create_token(user.id))
    return user


@router.post("/login", response_model=UserOut)
async def login(inp: LoginIn, response: Response):
    user = await db.users.find_one({"email": inp.email.lower()})
    if not user or not verify_password(inp.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    set_session_cookie(response, create_token(user["id"]))
    return UserOut(**user)


@router.post("/logout")
async def logout(response: Response):
    clear_session_cookie(response)
    return {"ok": True}


@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return UserOut(**user)
