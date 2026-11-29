# SPEC — DTL Maintenance Request Management System

Power-transmission maintenance request console (Delhi Transco Ltd. O&M wing): employees report
substation faults, supervisors assign technicians, technicians work the job, and every status
change/remark is logged to an audit trail.

- Frontend: React 19 + TS strict + Tailwind v4 + shadcn/ui (port 3000) — `frontend/src/`
- Backend: FastAPI + motor (MongoDB `app` DB) (port 8001) — every route on `api_router` under `/api`
- Auth: JWT (HS256, `JWT_SECRET` in backend/.env) inside an httpOnly cookie `dtl_session`
  (7-day TTL). Never returned in JSON. Frontend `lib/session.ts` owns the cache boundary:
  `beginSession()` after login/register, `endSession()` on every sign-out.

## Data model (Mongo collections)
- `users`: id (uuid), name, email (unique, lowercase), password_hash (bcrypt), role, department, created_at
- `maintenance_requests`: id (uuid), request_code (unique `REQ-YYYY-NNNN` via `counters`), title,
  description, location, equipment, priority (low/medium/high), status, created_by, assigned_to,
  created_at, updated_at, completed_at
- `request_updates`: id, request_id, updated_by, old_status, new_status, remarks, created_at

## Roles + permissions (RBAC, deny-by-default — backend/lib/permissions.py `authorize()`)
- **employee**: create requests; view all; edit/cancel OWN request (edit only while pending; cancel while pending/assigned); remark on own requests
- **maintenance_staff**: view all; on requests ASSIGNED TO THEM: status transitions + remarks
- **admin**: everything — assign/reassign technicians (must be `maintenance_staff`), status override, cancel any active request, edit any request

## Status workflow (strict transitions)
Pending → Assigned → In Progress → Completed; Cancelled reachable from pending/assigned/in_progress.
`assigned` status only via the assign endpoint (never status endpoint); completed sets `completed_at`.
Terminal states accept no transitions. Denials: role/relationship → 403, missing doc → 404.

## Key endpoints (all on api_router, /api prefix)
- POST /auth/register · POST /auth/login · POST /auth/logout · GET /auth/me
- GET /users?role=maintenance_staff (technician dropdown)
- GET /requests?q=&status=&priority=&scope=all|mine|assigned (server-side filtering) · POST /requests
- GET/PATCH /requests/{id} · GET /requests/{id}/updates · POST /requests/{id}/assign
- POST /requests/{id}/status · POST /requests/{id}/cancel · POST /requests/{id}/remarks
- GET /dashboard/stats (6 KPIs + priority_open + recent_requests) · GET /history

## Frontend pages (routes in App.tsx)
/login, /register (public, split control-room panels with demo quick-login) · / (dashboard KPIs,
status mix, priority split, recent feed) · /requests (search + status tabs + priority/scope filters) ·
/requests/new · /requests/:id (stepper, assign card, workflow actions, remarks, timeline, edit dialog) ·
/history (audit table). RequireAuth gates the shell; fetch failures degrade to inline amber strips.

## Seed data (backend/seed.py — idempotent, skips if users exist)
5 users (see memory/test_credentials.md) + 9 realistic DTL substation requests across all
statuses/priorities with full timelines. Re-seed from scratch: drop users/maintenance_requests/
request_updates/counters collections, then `cd /app/backend && python seed.py`.

## Credentials
See memory/test_credentials.md (admin / 2 technicians / 2 employees).

## Tests
- pytest: `cd /app/backend && pytest` — tests/test_rbac.py (RBAC + workflow matrix against live uvicorn)
- Browser checks: /app/.emergent/scripts/checks/ + adhoc tier-1 scripts
