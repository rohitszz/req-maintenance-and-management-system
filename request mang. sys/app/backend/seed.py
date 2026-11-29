"""Seed demo accounts + sample DTL maintenance requests. Idempotent — skips when data exists.

Run: cd /app/backend && python seed.py
"""

import asyncio
import uuid
from datetime import timedelta

from lib.auth import hash_password
from lib.db import db, ensure_indexes
from lib.serialize import next_request_code, now

USERS = [
    # (email, name, role, department, password)
    ("admin@dtl.gov.in", "Anita Sharma", "admin", "O&M Division-I", "admin123"),
    ("tech@dtl.gov.in", "Ravi Kumar", "maintenance_staff", "Maintenance Crew A", "tech123"),
    ("tech2@dtl.gov.in", "Pooja Verma", "maintenance_staff", "Maintenance Crew B", "tech123"),
    ("employee@dtl.gov.in", "Arjun Mehta", "employee", "Transmission Line Division", "emp123"),
    ("employee2@dtl.gov.in", "Neha Singh", "employee", "Substation O&M", "emp123"),
]

# (title, description, location, equipment, priority, status, creator_email, assignee_email, hours_ago)
REQUESTS = [
    ("PTR-2 Buchholz alarm — frequent gas accumulation",
     "Buchholz relay on 220/66 kV PTR-2 has been tripping on gas alarm twice this week. Oil level normal; needs gas sampling and DGA analysis before evening peak.",
     "400 kV Bawana Substation", "Power Transformer (PTR)", "high", "in_progress",
     "employee@dtl.gov.in", "tech@dtl.gov.in", 30),
    ("SF6 gas pressure low — Bay-2 breaker",
     "Density monitor on Bay-2 SF6 circuit breaker shows pressure at 4.8 bar (nominal 5.2). Refill required and gasket inspection suspected near the mechanism housing.",
     "400 kV Maharani Bagh Substation", "Circuit Breaker (SF6)", "high", "assigned",
     "employee@dtl.gov.in", "tech2@dtl.gov.in", 20),
    ("SCADA RTU telemetry dropouts on feeder 4",
     "RTU at Wazirpur is intermittently losing comm with the master station — telemetry freezes for 2-3 minutes. Affects remote bay switching operations.",
     "220 kV Wazirpur Substation", "SCADA / RTU Telemetry Unit", "medium", "pending",
     "employee2@dtl.gov.in", None, 8),
    ("Battery bank cell voltage imbalance",
     "Cell 41 and 42 of the 110 V DC battery bank reading 1.9 V against 2.05 V average. Equalising charge required; AC plant health check due.",
     "220 kV Pragati Power Substation", "Battery Bank & DC Distribution", "medium", "completed",
     "employee@dtl.gov.in", "tech@dtl.gov.in", 96),
    ("Insulator flashover trace — Tower 112",
     "Flashover marks observed on top phase insulator string of Tower 112 after last night's dust storm. String replacement advisable at earliest shutdown window.",
     "220 kV Lodhi Road Substation", "Transmission Line Tower (400kV / 220kV)", "high", "completed",
     "employee2@dtl.gov.in", "tech2@dtl.gov.in", 120),
    ("GIS partial discharge anomaly — Bay 5",
     "UHF PD sensor on Bay 5 GIS recorded activity above the alert threshold during routine scan. Requesting PD mapping and defect localisation.",
     "400 kV Bamnauli Substation", "Gas Insulated Switchgear (GIS)", "high", "pending",
     "employee@dtl.gov.in", None, 4),
    ("CT junction box water ingress",
     "Rainwater found inside CT junction box at marshalling kiosk — terminal covers degraded. Drying, resealing and megger check of secondary circuits needed.",
     "220 kV Sarita Vihar Substation", "Current Transformer (CT / PT)", "medium", "in_progress",
     "employee2@dtl.gov.in", "tech@dtl.gov.in", 48),
    ("Bus reactor abnormal hum — Phase R",
     "Audible hum from Phase R bus reactor is louder than usual during low-load hours. Suspect core clamp loosening; vibration reading to be taken.",
     "400 kV Mundka Substation", "Bus Reactor / Shunt Reactor", "low", "pending",
     "employee@dtl.gov.in", None, 26),
    ("DC earth fault on Bay-3 lighting circuit",
     "DC earth fault lamp glowing on Bay-3 annunciation panel since morning shift. Traced to the yard lighting circuit; to be checked during the next permitted outage.",
     "220 kV Okhla Substation", "Battery Bank & DC Distribution", "low", "cancelled",
     "employee2@dtl.gov.in", None, 72),
]


async def main() -> None:
    if await db.users.count_documents({}) > 0:
        print("Seed skipped — data already present")
        return

    await ensure_indexes()

    users_by_email: dict[str, dict] = {}
    for email, name, role, department, password in USERS:
        doc = {
            "id": str(uuid.uuid4()),
            "name": name,
            "email": email,
            "role": role,
            "department": department,
            "password_hash": hash_password(password),
            "created_at": now(),
        }
        await db.users.insert_one(doc)
        users_by_email[email] = doc

    for idx, (title, description, location, equipment, priority, status, creator_email, assignee_email, hours_ago) in enumerate(REQUESTS):
        creator = users_by_email[creator_email]
        assignee = users_by_email[assignee_email] if assignee_email else None
        created_at = now() - timedelta(hours=hours_ago, minutes=37 * idx % 90)
        completed_at = None
        if status == "completed":
            completed_at = now() - timedelta(hours=max(hours_ago - 40, 1))

        doc = {
            "id": str(uuid.uuid4()),
            "request_code": await next_request_code(),
            "title": title,
            "description": description,
            "location": location,
            "equipment": equipment,
            "priority": priority,
            "status": status,
            "created_by": creator["id"],
            "assigned_to": assignee["id"] if assignee else None,
            "created_at": created_at,
            "updated_at": completed_at or created_at,
            "completed_at": completed_at,
        }
        await db.maintenance_requests.insert_one(doc)

        updates: list[dict] = []
        base = {"request_id": doc["id"], "created_at": created_at}
        updates.append(base | {
            "id": str(uuid.uuid4()), "updated_by": creator["id"],
            "old_status": None, "new_status": "pending", "remarks": "Request raised.",
            "created_at": created_at,
        })
        if assignee is not None and status != "pending":
            updates.append(base | {
                "id": str(uuid.uuid4()), "updated_by": users_by_email["admin@dtl.gov.in"]["id"],
                "old_status": "pending", "new_status": "assigned",
                "remarks": f"Assigned to {assignee['name']}.",
                "created_at": created_at + timedelta(hours=2),
            })
        if status in ("in_progress", "completed"):
            updates.append(base | {
                "id": str(uuid.uuid4()), "updated_by": assignee["id"],
                "old_status": "assigned", "new_status": "in_progress",
                "remarks": "Work started on site.",
                "created_at": created_at + timedelta(hours=6),
            })
        if status == "completed":
            updates.append(base | {
                "id": str(uuid.uuid4()), "updated_by": assignee["id"],
                "old_status": "in_progress", "new_status": "completed",
                "remarks": "Work completed and bay restored. Test readings within limits.",
                "created_at": completed_at,
            })
        if status == "cancelled":
            updates.append(base | {
                "id": str(uuid.uuid4()), "updated_by": creator["id"],
                "old_status": "pending", "new_status": "cancelled",
                "remarks": "Duplicate of an earlier complaint — cancelled by raiser.",
                "created_at": created_at + timedelta(hours=3),
            })
        await db.request_updates.insert_many(updates)

    print(f"Seeded {len(USERS)} users and {len(REQUESTS)} maintenance requests")


if __name__ == "__main__":
    asyncio.run(main())
