"""One authorization decision point for the whole app. Deny-by-default.

RBAC (role layer) + ownership/relationship (object layer) in a single `authorize()`
call so no route scatters ad-hoc checks. Every route takes the principal from the
verified cookie dependency, never from request data.
"""

from fastapi import HTTPException

ROLE_ADMIN = "admin"
ROLE_TECH = "maintenance_staff"
ROLE_EMPLOYEE = "employee"

# Workflow: Pending → Assigned → In Progress → Completed; cancelled while still active.
VALID_TRANSITIONS: dict[str, tuple[str, ...]] = {
    "pending": ("assigned", "cancelled"),
    "assigned": ("in_progress", "cancelled"),
    "in_progress": ("completed", "cancelled"),
    "completed": (),
    "cancelled": (),
}


def forbidden(detail: str = "You do not have permission to perform this action") -> None:
    raise HTTPException(status_code=403, detail=detail)


def not_found(detail: str = "Request not found") -> None:
    raise HTTPException(status_code=404, detail=detail)


def is_admin(user: dict) -> bool:
    return user["role"] == ROLE_ADMIN


def is_creator(user: dict, req: dict) -> bool:
    return req.get("created_by") == user["id"]


def is_assignee(user: dict, req: dict) -> bool:
    return req.get("assigned_to") == user["id"]


def authorize(user: dict, action: str, req: dict | None = None, new_status: str | None = None) -> None:
    """Raise 403 unless the action is explicitly allowed for this principal on this resource."""
    role = user["role"]
    ok = False
    if action == "request:create":
        ok = role in (ROLE_EMPLOYEE, ROLE_TECH, ROLE_ADMIN)
    elif req is not None and action == "request:edit":
        ok = is_admin(user) or (is_creator(user, req) and req["status"] == "pending")
    elif req is not None and action == "request:cancel":
        ok = is_admin(user) or (is_creator(user, req) and req["status"] in ("pending", "assigned"))
    elif action == "request:assign":
        ok = is_admin(user)
    elif req is not None and action == "request:status":
        ok = (
            new_status in VALID_TRANSITIONS.get(req["status"], ())
            and (is_admin(user) or (role == ROLE_TECH and is_assignee(user, req)))
        )
    elif req is not None and action == "request:remark":
        ok = is_admin(user) or is_creator(user, req) or is_assignee(user, req)
    if not ok:
        forbidden()
