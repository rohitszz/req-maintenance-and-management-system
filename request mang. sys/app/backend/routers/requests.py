"""Maintenance request routes — create/list/detail/edit, assignment, status workflow, remarks.

Authorization goes through lib.permissions.authorize() for every action; the list
endpoint compiles filters into the Mongo query predicate (never fetch-then-filter).
"""

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from lib.auth import get_current_user
from lib.db import db
from lib.permissions import authorize, forbidden
from lib.serialize import (
    aware,
    escape_regex,
    get_request_or_404,
    hydrate_requests,
    log_update,
    name_map,
    next_request_code,
    now,
)
from models.maintenance import (
    AssignIn,
    CancelIn,
    MaintenanceRequestOut,
    RemarkIn,
    RequestCreate,
    RequestEditIn,
    RequestUpdateOut,
    StatusIn,
)

router = APIRouter(prefix="/requests", tags=["requests"])

DEFAULT_REMARKS = {
    "assigned": "Work assigned.",
    "in_progress": "Work started on site.",
    "completed": "Work completed and bay restored.",
    "cancelled": "Request cancelled.",
}


@router.get("", response_model=List[MaintenanceRequestOut])
async def list_requests(
    _user: dict = Depends(get_current_user),
    q: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    scope: str = "all",
):
    flt: dict = {}
    if status:
        flt["status"] = status
    if priority:
        flt["priority"] = priority
    if scope == "mine":
        flt["created_by"] = _user["id"]
    elif scope == "assigned":
        flt["assigned_to"] = _user["id"]
    if q and q.strip():
        rx = escape_regex(q.strip())
        flt["$or"] = [{"title": rx}, {"description": rx}, {"location": rx}, {"request_code": rx}]
    docs = await db.maintenance_requests.find(flt).sort("created_at", -1).to_list(1000)
    return await hydrate_requests(docs)


@router.post("", response_model=MaintenanceRequestOut, status_code=201)
async def create_request(inp: RequestCreate, user: dict = Depends(get_current_user)):
    authorize(user, "request:create")
    ts = now()
    doc = {
        "id": str(uuid.uuid4()),
        "request_code": await next_request_code(),
        **inp.model_dump(),
        "status": "pending",
        "created_by": user["id"],
        "assigned_to": None,
        "created_at": ts,
        "updated_at": ts,
        "completed_at": None,
    }
    await db.maintenance_requests.insert_one(doc)
    await log_update(doc["id"], user, None, "pending", "Request raised.")
    return (await hydrate_requests([doc]))[0]


@router.get("/{request_id}", response_model=MaintenanceRequestOut)
async def get_request(request_id: str, _user: dict = Depends(get_current_user)):
    doc = await get_request_or_404(request_id)
    return (await hydrate_requests([doc]))[0]


@router.get("/{request_id}/updates", response_model=List[RequestUpdateOut])
async def get_updates(request_id: str, _user: dict = Depends(get_current_user)):
    await get_request_or_404(request_id)
    docs = await db.request_updates.find({"request_id": request_id}).sort("created_at", 1).to_list(1000)
    names = await name_map([d.get("updated_by") for d in docs])
    return [
        RequestUpdateOut(**{**d, "created_at": aware(d.get("created_at")), "updated_by_name": names.get(d.get("updated_by"), "")})
        for d in docs
    ]


@router.patch("/{request_id}", response_model=MaintenanceRequestOut)
async def edit_request(request_id: str, inp: RequestEditIn, user: dict = Depends(get_current_user)):
    doc = await get_request_or_404(request_id)
    authorize(user, "request:edit", doc)
    changes = inp.model_dump(exclude_none=True)
    if changes:
        await db.maintenance_requests.update_one(
            {"id": request_id}, {"$set": {**changes, "updated_at": now()}}
        )
        await log_update(request_id, user, doc["status"], doc["status"], "Request details edited.")
    updated = await get_request_or_404(request_id)
    return (await hydrate_requests([updated]))[0]


@router.post("/{request_id}/assign", response_model=MaintenanceRequestOut)
async def assign_request(request_id: str, inp: AssignIn, user: dict = Depends(get_current_user)):
    doc = await get_request_or_404(request_id)
    authorize(user, "request:assign", doc)
    if doc["status"] in ("completed", "cancelled"):
        forbidden("Completed or cancelled requests cannot be assigned")
    tech = await db.users.find_one({"id": inp.assigned_to})
    if not tech or tech["role"] != "maintenance_staff":
        raise HTTPException(status_code=400, detail="Selected user is not maintenance staff")
    old_status = doc["status"]
    new_status = "assigned" if old_status == "pending" else old_status
    await db.maintenance_requests.update_one(
        {"id": request_id},
        {"$set": {"assigned_to": inp.assigned_to, "status": new_status, "updated_at": now()}},
    )
    await log_update(request_id, user, old_status, new_status, f"Assigned to {tech['name']}.")
    updated = await get_request_or_404(request_id)
    return (await hydrate_requests([updated]))[0]


async def _apply_transition(request_id: str, doc: dict, new_status: str, user: dict, remarks: str) -> None:
    sets = {"status": new_status, "updated_at": now()}
    if new_status == "completed":
        sets["completed_at"] = now()
    await db.maintenance_requests.update_one({"id": request_id}, {"$set": sets})
    await log_update(request_id, user, doc["status"], new_status, remarks)


@router.post("/{request_id}/status", response_model=MaintenanceRequestOut)
async def update_status(request_id: str, inp: StatusIn, user: dict = Depends(get_current_user)):
    doc = await get_request_or_404(request_id)
    authorize(user, "request:status", doc, new_status=inp.status)
    if inp.status == "assigned":
        forbidden("Use the assign action to move a request to Assigned")
    remarks = inp.remarks.strip() or DEFAULT_REMARKS[inp.status]
    await _apply_transition(request_id, doc, inp.status, user, remarks)
    updated = await get_request_or_404(request_id)
    return (await hydrate_requests([updated]))[0]


@router.post("/{request_id}/cancel", response_model=MaintenanceRequestOut)
async def cancel_request(request_id: str, user: dict = Depends(get_current_user), inp: Optional[CancelIn] = None):
    doc = await get_request_or_404(request_id)
    authorize(user, "request:cancel", doc)
    remarks = (inp.remarks.strip() if inp else "") or DEFAULT_REMARKS["cancelled"]
    await _apply_transition(request_id, doc, "cancelled", user, remarks)
    updated = await get_request_or_404(request_id)
    return (await hydrate_requests([updated]))[0]


@router.post("/{request_id}/remarks", response_model=RequestUpdateOut, status_code=201)
async def add_remark(request_id: str, inp: RemarkIn, user: dict = Depends(get_current_user)):
    doc = await get_request_or_404(request_id)
    authorize(user, "request:remark", doc)
    entry = await log_update(request_id, user, doc["status"], doc["status"], inp.remarks.strip())
    return RequestUpdateOut(**{**entry, "updated_by_name": user["name"]})
