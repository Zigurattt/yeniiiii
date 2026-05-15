"""
Avukatımdan – Lawyer workspace endpoints (clients, services, hearings, availability).
Currently uses MongoDB; will migrate to Supabase tables once seeded.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

router = APIRouter(prefix="/lawyer", tags=["lawyer-workspace"])


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def _get_lawyer(request: Request) -> dict:
    from server import get_current_user, security  # noqa
    creds = await security(request)
    user = await get_current_user(creds=creds)
    if user["role"] != "lawyer":
        raise HTTPException(403, "Sadece avukatlar")
    return user


# ─────────────────────────────────────────────────────────────────────────────
# Clients (derived from appointments)
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/clients")
async def my_clients(request: Request):
    db = request.app.state.db
    user = await _get_lawyer(request)
    pipeline = [
        {"$match": {"lawyer_id": user["id"]}},
        {"$group": {
            "_id": "$client_id",
            "client_name": {"$first": "$client_name"},
            "last_at": {"$max": "$scheduled_at"},
            "appointment_count": {"$sum": 1},
        }},
        {"$sort": {"last_at": -1}},
    ]
    rows = await db.appointments.aggregate(pipeline).to_list(length=200)
    return [
        {
            "id": r["_id"],
            "name": r["client_name"],
            "last_at": r["last_at"],
            "appointment_count": r["appointment_count"],
        }
        for r in rows
        if r["_id"]
    ]


@router.get("/clients/{client_id}")
async def client_360(request: Request, client_id: str):
    db = request.app.state.db
    user = await _get_lawyer(request)
    # Cross-check the client is theirs (any appointment)
    appt_count = await db.appointments.count_documents({
        "lawyer_id": user["id"],
        "client_id": client_id,
    })
    if appt_count == 0:
        raise HTTPException(404, "Müvekkil bulunamadı")
    client = await db.users.find_one({"id": client_id}, {"_id": 0, "hashed_password": 0})
    appts = await db.appointments.find(
        {"lawyer_id": user["id"], "client_id": client_id}, {"_id": 0}
    ).sort("scheduled_at", -1).to_list(length=50)
    cases = await db.cases.find(
        {"lawyer_id": user["id"], "client_id": client_id}, {"_id": 0}
    ).sort("updated_at", -1).to_list(length=50)
    payments = await db.payments.find(
        {"customer_id": client_id}, {"_id": 0}
    ).sort("created_at", -1).to_list(length=50)
    msgs_count = await db.messages.count_documents({
        "$or": [
            {"sender_id": user["id"], "receiver_id": client_id},
            {"sender_id": client_id, "receiver_id": user["id"]},
        ]
    })
    total_paid = sum(p.get("amount", 0) for p in payments if p.get("status") == "succeeded")
    return {
        "client": client,
        "stats": {
            "appointments": len(appts),
            "cases": len(cases),
            "messages": msgs_count,
            "total_paid": total_paid,
        },
        "appointments": appts[:10],
        "cases": cases[:10],
        "payments": payments[:10],
    }


# ─────────────────────────────────────────────────────────────────────────────
# Services catalog (Hizmet Kataloğum)
# ─────────────────────────────────────────────────────────────────────────────
class ServiceIn(BaseModel):
    name: str
    description: Optional[str] = None
    category: str = "Genel"
    duration_minutes: int = 30
    price: float = 0
    consultation_type: str = "online"  # online | office
    active: bool = True


@router.post("/services")
async def create_service(request: Request, payload: ServiceIn):
    db = request.app.state.db
    user = await _get_lawyer(request)
    doc = {
        "id": str(uuid.uuid4()),
        "lawyer_id": user["id"],
        **payload.dict(),
        "created_at": _now(),
        "updated_at": _now(),
    }
    await db.services.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.get("/services")
async def list_services(request: Request):
    db = request.app.state.db
    user = await _get_lawyer(request)
    cursor = db.services.find({"lawyer_id": user["id"]}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(length=200)


@router.patch("/services/{service_id}")
async def update_service(request: Request, service_id: str, payload: ServiceIn):
    db = request.app.state.db
    user = await _get_lawyer(request)
    upd = {**payload.dict(), "updated_at": _now()}
    res = await db.services.update_one(
        {"id": service_id, "lawyer_id": user["id"]}, {"$set": upd}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Hizmet bulunamadı")
    s = await db.services.find_one({"id": service_id}, {"_id": 0})
    return s


@router.delete("/services/{service_id}")
async def delete_service(request: Request, service_id: str):
    db = request.app.state.db
    user = await _get_lawyer(request)
    res = await db.services.delete_one({"id": service_id, "lawyer_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Hizmet bulunamadı")
    return {"ok": True}


# ─────────────────────────────────────────────────────────────────────────────
# Hearings & Deadlines
# ─────────────────────────────────────────────────────────────────────────────
class HearingIn(BaseModel):
    case_id: Optional[str] = None
    title: str
    court: Optional[str] = None
    hearing_at: datetime
    location: Optional[str] = None
    notes: Optional[str] = None


@router.post("/hearings")
async def create_hearing(request: Request, payload: HearingIn):
    db = request.app.state.db
    user = await _get_lawyer(request)
    doc = {
        "id": str(uuid.uuid4()),
        "lawyer_id": user["id"],
        **payload.dict(),
        "created_at": _now(),
    }
    await db.hearings.insert_one(doc)
    doc.pop("_id", None)
    return doc


@router.get("/hearings")
async def list_hearings(request: Request):
    db = request.app.state.db
    user = await _get_lawyer(request)
    cursor = db.hearings.find({"lawyer_id": user["id"]}, {"_id": 0}).sort("hearing_at", 1)
    return await cursor.to_list(length=300)


@router.delete("/hearings/{hearing_id}")
async def delete_hearing(request: Request, hearing_id: str):
    db = request.app.state.db
    user = await _get_lawyer(request)
    res = await db.hearings.delete_one({"id": hearing_id, "lawyer_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Duruşma bulunamadı")
    return {"ok": True}


# ─────────────────────────────────────────────────────────────────────────────
# Availability (weekly slots: day_of_week 0=Mon..6=Sun, start "HH:MM", end "HH:MM")
# ─────────────────────────────────────────────────────────────────────────────
class AvailabilitySlot(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    start_time: str  # "09:00"
    end_time: str    # "12:00"
    enabled: bool = True


class AvailabilityPayload(BaseModel):
    slots: List[AvailabilitySlot]
    timezone: str = "Europe/Istanbul"


@router.put("/availability")
async def set_availability(request: Request, payload: AvailabilityPayload):
    db = request.app.state.db
    user = await _get_lawyer(request)
    doc = {
        "lawyer_id": user["id"],
        "slots": [s.dict() for s in payload.slots],
        "timezone": payload.timezone,
        "updated_at": _now(),
    }
    await db.availability.update_one(
        {"lawyer_id": user["id"]}, {"$set": doc}, upsert=True
    )
    doc.pop("_id", None)
    return doc


@router.get("/availability")
async def get_availability(request: Request):
    db = request.app.state.db
    user = await _get_lawyer(request)
    d = await db.availability.find_one({"lawyer_id": user["id"]}, {"_id": 0})
    if not d:
        return {"slots": [], "timezone": "Europe/Istanbul"}
    return d
