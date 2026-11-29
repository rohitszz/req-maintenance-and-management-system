"""RBAC + workflow matrix smoke — run against the live uvicorn process (conftest)."""

import uuid

EMPLOYEE = {"email": "employee@dtl.gov.in", "password": "emp123"}
TECH = {"email": "tech@dtl.gov.in", "password": "tech123"}
TECH2 = {"email": "tech2@dtl.gov.in", "password": "tech123"}
ADMIN = {"email": "admin@dtl.gov.in", "password": "admin123"}

PAYLOAD = {
    "title": "RBAC smoke request",
    "description": "Created by the automated RBAC smoke test.",
    "location": "220 kV Okhla Substation",
    "priority": "low",
}


def _login(client, creds):
    res = client.post("/auth/login", json=creds)
    assert res.status_code == 200, res.text
    return res.json()


def _create(client):
    res = client.post("/requests", json=PAYLOAD)
    assert res.status_code == 201, res.text
    return res.json()


def test_anonymous_is_denied(client):
    assert client.get("/requests").status_code == 401
    assert client.get("/dashboard/stats").status_code == 401


def test_login_rejects_bad_password(client):
    assert client.post("/auth/login", json={"email": EMPLOYEE["email"], "password": "wrong"}).status_code == 401


def test_register_rejects_short_password(client):
    res = client.post("/auth/register", json={
        "name": "Temp User", "email": f"temp-{uuid.uuid4().hex[:8]}@dtl.gov.in",
        "password": "abc", "role": "employee", "department": "O&M",
    })
    assert res.status_code == 422


def test_employee_cannot_assign(client):
    _login(client, EMPLOYEE)
    req = _create(client)
    techs = client.get("/users", params={"role": "maintenance_staff"}).json()
    res = client.post(f"/requests/{req['id']}/assign", json={"assigned_to": techs[0]["id"]})
    assert res.status_code == 403


def test_employee_cannot_edit_others_request(client):
    _login(client, ADMIN)
    req = _create(client)
    _login(client, EMPLOYEE)
    res = client.patch(f"/requests/{req['id']}", json={"priority": "high"})
    assert res.status_code == 403


def test_creator_can_edit_own_pending_request(client):
    _login(client, EMPLOYEE)
    req = _create(client)
    res = client.patch(f"/requests/{req['id']}", json={"priority": "high"})
    assert res.status_code == 200 and res.json()["priority"] == "high"


def test_unassigned_tech_cannot_update_status(client):
    _login(client, ADMIN)
    req = _create(client)
    techs = client.get("/users", params={"role": "maintenance_staff"}).json()
    tech2 = next(t for t in techs if t["email"] == TECH2["email"])
    assert client.post(f"/requests/{req['id']}/assign", json={"assigned_to": tech2["id"]}).status_code == 200

    _login(client, TECH)
    res = client.post(f"/requests/{req['id']}/status", json={"status": "in_progress", "remarks": ""})
    assert res.status_code == 403

    _login(client, TECH2)
    res = client.post(f"/requests/{req['id']}/status", json={"status": "in_progress", "remarks": ""})
    assert res.status_code == 200 and res.json()["status"] == "in_progress"


def test_full_workflow_and_completion_date(client):
    _login(client, ADMIN)
    req = _create(client)
    rid = req["id"]
    techs = client.get("/users", params={"role": "maintenance_staff"}).json()
    tech = next(t for t in techs if t["email"] == TECH["email"])

    assert client.post(f"/requests/{rid}/assign", json={"assigned_to": tech["id"]}).status_code == 200
    _login(client, TECH)
    assert client.post(f"/requests/{rid}/status", json={"status": "in_progress", "remarks": "On site"}).status_code == 200
    res = client.post(f"/requests/{rid}/status", json={"status": "completed", "remarks": "Done"})
    assert res.status_code == 200 and res.json()["completed_at"] is not None

    detail = client.get(f"/requests/{rid}").json()
    assert detail["status"] == "completed" and detail["assigned_to_name"] == tech["name"]
    updates = client.get(f"/requests/{rid}/updates").json()
    assert len(updates) == 4


def test_invalid_transition_rejected(client):
    _login(client, ADMIN)
    req = _create(client)
    res = client.post(f"/requests/{req['id']}/status", json={"status": "completed", "remarks": ""})
    assert res.status_code == 403


def test_missing_request_returns_404(client):
    _login(client, EMPLOYEE)
    assert client.get("/requests/does-not-exist").status_code == 404
