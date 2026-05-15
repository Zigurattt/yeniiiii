"""
Avukatımdan extras:
  - Cases (full CRUD)
  - Lawyer Verification (baro sicil submit + admin approval)
  - 2FA email OTP
  - Admin endpoints (pending lawyers, approve/reject)
  - Subscription packages (mock)
  - Lawyer earnings stats by week
"""
from __future__ import annotations

import os
import random
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field

router = APIRouter(tags=["extras"])

ADMIN_API_KEY = os.environ.get("ADMIN_API_KEY", "admin-secret-change-me-1234567890")


def _now() -> datetime:
    return datetime.now(timezone.utc)


# ── Auth helper (lazy import to avoid circular) ───────────────────────────────
async def _get_user(request: Request) -> dict:
    from server import get_current_user, security  # noqa
    creds = await security(request)
    return await get_current_user(creds=creds)


def _require_admin(x_admin_key: str = Header(default="")) -> bool:
    if x_admin_key != ADMIN_API_KEY:
        raise HTTPException(403, "Admin yetkisi yok")
    return True


# ──────────────────────────────────────────────────────────────────────────────
# Cases
# ──────────────────────────────────────────────────────────────────────────────
case_router = APIRouter(prefix="/cases", tags=["cases"])

CaseStatus = Literal["draft", "open", "in_progress", "hearing", "closed", "archived"]


class CaseCreate(BaseModel):
    title: str
    case_type: str  # Aile, Ceza, İş, etc.
    description: Optional[str] = None
    lawyer_id: Optional[str] = None  # if client creates a case linked to lawyer
    client_id: Optional[str] = None  # if lawyer creates a case
    court: Optional[str] = None
    case_number: Optional[str] = None


class CaseOut(BaseModel):
    id: str
    title: str
    case_type: str
    description: Optional[str] = None
    status: CaseStatus
    lawyer_id: Optional[str] = None
    lawyer_name: Optional[str] = None
    client_id: Optional[str] = None
    client_name: Optional[str] = None
    court: Optional[str] = None
    case_number: Optional[str] = None
    next_hearing_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[CaseStatus] = None
    court: Optional[str] = None
    case_number: Optional[str] = None
    next_hearing_at: Optional[datetime] = None


@case_router.post("", response_model=CaseOut)
async def create_case(request: Request, payload: CaseCreate):
    db = request.app.state.db
    user = await _get_user(request)
    case_id = str(uuid.uuid4())
    if user["role"] == "client":
        client_id = user["id"]
        client_name = user["full_name"]
        lawyer_id = payload.lawyer_id
        lawyer_name = None
        if lawyer_id:
            lp = await db.lawyer_profiles.find_one({"user_id": lawyer_id}, {"_id": 0})
            if lp:
                lawyer_name = lp["full_name"]
    else:  # lawyer
        lawyer_id = user["id"]
        lawyer_name = user["full_name"]
        client_id = payload.client_id
        client_name = None
        if client_id:
            cu = await db.users.find_one({"id": client_id}, {"_id": 0})
            if cu:
                client_name = cu["full_name"]

    doc = {
        "id": case_id,
        "title": payload.title,
        "case_type": payload.case_type,
        "description": payload.description,
        "status": "open",
        "lawyer_id": lawyer_id,
        "lawyer_name": lawyer_name,
        "client_id": client_id,
        "client_name": client_name,
        "court": payload.court,
        "case_number": payload.case_number,
        "next_hearing_at": None,
        "created_at": _now(),
        "updated_at": _now(),
    }
    await db.cases.insert_one(doc)
    doc.pop("_id", None)
    return CaseOut(**doc)


@case_router.get("", response_model=List[CaseOut])
async def list_my_cases(request: Request):
    db = request.app.state.db
    user = await _get_user(request)
    key = "client_id" if user["role"] == "client" else "lawyer_id"
    cursor = db.cases.find({key: user["id"]}, {"_id": 0}).sort("updated_at", -1)
    return [CaseOut(**c) async for c in cursor]


@case_router.get("/{case_id}", response_model=CaseOut)
async def get_case(request: Request, case_id: str):
    db = request.app.state.db
    user = await _get_user(request)
    c = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Dava bulunamadı")
    if user["id"] not in (c.get("client_id"), c.get("lawyer_id")):
        raise HTTPException(403, "Yetkisiz")
    return CaseOut(**c)


@case_router.patch("/{case_id}", response_model=CaseOut)
async def update_case(request: Request, case_id: str, payload: CaseUpdate):
    db = request.app.state.db
    user = await _get_user(request)
    c = await db.cases.find_one({"id": case_id}, {"_id": 0})
    if not c:
        raise HTTPException(404, "Dava bulunamadı")
    if user["id"] not in (c.get("client_id"), c.get("lawyer_id")):
        raise HTTPException(403, "Yetkisiz")
    upd = {k: v for k, v in payload.dict().items() if v is not None}
    upd["updated_at"] = _now()
    await db.cases.update_one({"id": case_id}, {"$set": upd})
    c.update(upd)
    return CaseOut(**c)


# ──────────────────────────────────────────────────────────────────────────────
# Lawyer Verification (baro sicil)
# ──────────────────────────────────────────────────────────────────────────────
ver_router = APIRouter(prefix="/verification", tags=["verification"])

VerStatus = Literal["pending", "approved", "rejected"]


class VerifyRequest(BaseModel):
    bar_number: str = Field(..., min_length=3)
    bar_city: str
    full_name: str
    id_number: Optional[str] = None  # TC kimlik
    phone: str
    diploma_url: Optional[str] = None  # base64 or URL
    bar_card_url: Optional[str] = None
    notes: Optional[str] = None


class VerifyOut(BaseModel):
    id: str
    user_id: str
    bar_number: str
    bar_city: str
    full_name: str
    phone: str
    status: VerStatus
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewer_note: Optional[str] = None


@ver_router.post("/submit", response_model=VerifyOut)
async def submit_verification(request: Request, payload: VerifyRequest):
    db = request.app.state.db
    user = await _get_user(request)
    if user["role"] != "lawyer":
        raise HTTPException(403, "Sadece avukatlar başvurabilir")
    existing = await db.verifications.find_one(
        {"user_id": user["id"], "status": "pending"}, {"_id": 0}
    )
    if existing:
        return VerifyOut(**existing)
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "bar_number": payload.bar_number,
        "bar_city": payload.bar_city,
        "full_name": payload.full_name,
        "id_number": payload.id_number,
        "phone": payload.phone,
        "diploma_url": payload.diploma_url,
        "bar_card_url": payload.bar_card_url,
        "notes": payload.notes,
        "status": "pending",
        "submitted_at": _now(),
        "reviewed_at": None,
        "reviewer_note": None,
    }
    await db.verifications.insert_one(doc)
    # Notify admin via notifications (admin user id sentinel)
    await db.notifications.insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": "_admin_",
            "title": "Yeni Avukat Doğrulama Talebi",
            "body": f"{payload.full_name} - {payload.bar_city} Barosu",
            "type": "verification",
            "read": False,
            "created_at": _now(),
        }
    )
    return VerifyOut(**doc)


@ver_router.get("/me", response_model=Optional[VerifyOut])
async def my_verification(request: Request):
    db = request.app.state.db
    user = await _get_user(request)
    if user["role"] != "lawyer":
        return None
    doc = await db.verifications.find_one(
        {"user_id": user["id"]}, {"_id": 0}, sort=[("submitted_at", -1)]
    )
    return VerifyOut(**doc) if doc else None


# ──────────────────────────────────────────────────────────────────────────────
# 2FA Email OTP (in-memory storage of latest OTP per user, expires 5 min)
# ──────────────────────────────────────────────────────────────────────────────
twofa_router = APIRouter(prefix="/2fa", tags=["2fa"])


class TwoFAEnableRequest(BaseModel):
    method: Literal["email", "sms"] = "email"


class TwoFAVerifyRequest(BaseModel):
    code: str


@twofa_router.post("/enable")
async def enable_2fa(request: Request, payload: TwoFAEnableRequest):
    db = request.app.state.db
    user = await _get_user(request)
    code = f"{random.randint(0, 999999):06d}"
    expires = _now() + timedelta(minutes=5)
    await db.otps.update_one(
        {"user_id": user["id"], "purpose": "2fa_enable"},
        {"$set": {"code": code, "expires_at": expires, "method": payload.method, "created_at": _now()}},
        upsert=True,
    )
    # In real life, send email/SMS. Here we return the code for sandbox demo.
    return {
        "message": "Doğrulama kodu gönderildi",
        "method": payload.method,
        "destination_masked": _mask_email(user["email"]) if payload.method == "email" else user.get("phone"),
        "expires_in_seconds": 300,
        # NOTE: For sandbox demo only. Remove in production.
        "_demo_code": code,
    }


@twofa_router.post("/verify")
async def verify_2fa(request: Request, payload: TwoFAVerifyRequest):
    db = request.app.state.db
    user = await _get_user(request)
    rec = await db.otps.find_one({"user_id": user["id"], "purpose": "2fa_enable"}, {"_id": 0})
    if not rec:
        raise HTTPException(400, "Önce kod talep edin")
    exp = rec["expires_at"]
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < _now():
        raise HTTPException(400, "Kod süresi doldu")
    if rec["code"] != payload.code.strip():
        raise HTTPException(400, "Kod hatalı")
    await db.users.update_one({"id": user["id"]}, {"$set": {"two_factor_enabled": True, "two_factor_method": rec["method"]}})
    await db.otps.delete_one({"user_id": user["id"], "purpose": "2fa_enable"})
    return {"ok": True, "two_factor_enabled": True}


@twofa_router.post("/disable")
async def disable_2fa(request: Request):
    db = request.app.state.db
    user = await _get_user(request)
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"two_factor_enabled": False, "two_factor_method": None}},
    )
    return {"ok": True, "two_factor_enabled": False}


@twofa_router.get("/status")
async def two_factor_status(request: Request):
    user = await _get_user(request)
    return {
        "two_factor_enabled": bool(user.get("two_factor_enabled", False)),
        "two_factor_method": user.get("two_factor_method"),
    }


def _mask_email(email: str) -> str:
    try:
        local, dom = email.split("@", 1)
        if len(local) <= 2:
            return f"{local[0]}**@{dom}"
        return f"{local[0]}{'*' * (len(local) - 2)}{local[-1]}@{dom}"
    except Exception:
        return "***"


# ──────────────────────────────────────────────────────────────────────────────
# Admin (pending lawyer verifications, approve/reject)
# ──────────────────────────────────────────────────────────────────────────────
admin_router = APIRouter(prefix="/admin", tags=["admin"])


class AdminApproveRequest(BaseModel):
    approve: bool
    reviewer_note: Optional[str] = None


@admin_router.get("/verifications", response_model=List[VerifyOut])
async def admin_list_verifications(
    request: Request,
    status: VerStatus = "pending",
    _: bool = Depends(_require_admin),
):
    db = request.app.state.db
    cursor = db.verifications.find({"status": status}, {"_id": 0}).sort("submitted_at", -1).limit(200)
    return [VerifyOut(**d) async for d in cursor]


@admin_router.post("/verifications/{ver_id}/decide")
async def admin_decide(
    request: Request,
    ver_id: str,
    payload: AdminApproveRequest,
    _: bool = Depends(_require_admin),
):
    db = request.app.state.db
    rec = await db.verifications.find_one({"id": ver_id}, {"_id": 0})
    if not rec:
        raise HTTPException(404, "Talep bulunamadı")
    new_status: VerStatus = "approved" if payload.approve else "rejected"
    await db.verifications.update_one(
        {"id": ver_id},
        {"$set": {
            "status": new_status,
            "reviewed_at": _now(),
            "reviewer_note": payload.reviewer_note,
        }},
    )
    # If approved -> mark lawyer profile as verified and set bar_number
    if payload.approve:
        await db.lawyer_profiles.update_one(
            {"user_id": rec["user_id"]},
            {"$set": {
                "verified": True,
                "bar_number": rec["bar_number"],
                "city": rec.get("bar_city") or "İstanbul",
            }},
        )
        await db.users.update_one(
            {"id": rec["user_id"]},
            {"$set": {"verified": True, "demo_mode": False}},
        )
    # Notify lawyer
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": rec["user_id"],
        "title": "Doğrulama Sonucu",
        "body": "Başvurunuz onaylandı." if payload.approve else f"Reddedildi: {payload.reviewer_note or ''}",
        "type": "verification",
        "read": False,
        "created_at": _now(),
    })
    return {"ok": True, "status": new_status}


@admin_router.get("/stats")
async def admin_stats(request: Request, _: bool = Depends(_require_admin)):
    db = request.app.state.db
    return {
        "users_total": await db.users.count_documents({}),
        "clients": await db.users.count_documents({"role": "client"}),
        "lawyers": await db.users.count_documents({"role": "lawyer"}),
        "pending_verifications": await db.verifications.count_documents({"status": "pending"}),
        "appointments_total": await db.appointments.count_documents({}),
        "cases_total": await db.cases.count_documents({}),
        "payments_succeeded": await db.payments.count_documents({"status": "succeeded"}),
    }


# ──────────────────────────────────────────────────────────────────────────────
# Subscription packages (mock data)
# ──────────────────────────────────────────────────────────────────────────────
sub_router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])

PACKAGES = [
    {
        "id": "starter",
        "name": "Başlangıç",
        "price": 0,
        "period": "ay",
        "features": [
            "5 müvekkil",
            "10 mesaj/ay",
            "Temel takvim",
            "Profil sayfası",
        ],
        "popular": False,
    },
    {
        "id": "pro",
        "name": "Profesyonel",
        "price": 499,
        "period": "ay",
        "features": [
            "Sınırsız müvekkil",
            "Sınırsız mesaj",
            "AI Dilekçe & Sözleşme",
            "Emsal Karar Arama",
            "Öncelikli destek",
        ],
        "popular": True,
    },
    {
        "id": "enterprise",
        "name": "Kurumsal",
        "price": 1499,
        "period": "ay",
        "features": [
            "Pro'daki her şey",
            "Çoklu kullanıcı (10 kişi)",
            "Beyaz etiket çözüm",
            "Özel entegrasyonlar",
            "7/24 telefonla destek",
        ],
        "popular": False,
    },
]


@sub_router.get("/packages")
async def list_packages():
    return PACKAGES


@sub_router.get("/current")
async def current_subscription(request: Request):
    db = request.app.state.db
    user = await _get_user(request)
    sub = await db.subscriptions.find_one({"user_id": user["id"]}, {"_id": 0})
    if not sub:
        return {"package_id": "starter", "status": "active", "renews_at": None}
    return sub


# ──────────────────────────────────────────────────────────────────────────────
# Earnings (weekly breakdown for lawyers)
# ──────────────────────────────────────────────────────────────────────────────
earn_router = APIRouter(prefix="/lawyer", tags=["earnings"])


@earn_router.get("/earnings")
async def lawyer_earnings(request: Request):
    db = request.app.state.db
    user = await _get_user(request)
    if user["role"] != "lawyer":
        raise HTTPException(403, "Sadece avukatlar")
    today = _now().replace(hour=0, minute=0, second=0, microsecond=0)
    start = today - timedelta(days=today.weekday() + 28)  # last 5 weeks
    pipeline = [
        {"$match": {"lawyer_id": user["id"], "status": "completed", "scheduled_at": {"$gte": start}}},
        {"$group": {
            "_id": {
                "year": {"$isoWeekYear": "$scheduled_at"},
                "week": {"$isoWeek": "$scheduled_at"},
            },
            "total": {"$sum": "$fee"},
            "count": {"$sum": 1},
        }},
        {"$sort": {"_id.year": 1, "_id.week": 1}},
    ]
    rows = await db.appointments.aggregate(pipeline).to_list(length=20)
    weeks = [
        {"year": r["_id"]["year"], "week": r["_id"]["week"], "amount": r["total"], "count": r["count"]}
        for r in rows
    ]
    # Cumulative totals
    total_all = sum(w["amount"] for w in weeks)
    return {"weeks": weeks, "total_period": total_all, "pending_payout": int(total_all * 0.92)}


# ──────────────────────────────────────────────────────────────────────────────
# Demo Mode helpers (create demo data on demand for a demo session)
# ──────────────────────────────────────────────────────────────────────────────
demo_router = APIRouter(prefix="/demo", tags=["demo"])


@demo_router.get("/data/lawyer")
async def demo_lawyer_data():
    """Public mock data used by demo mode without authentication."""
    return {
        "user": {
            "id": "demo-lawyer",
            "full_name": "Av. Demo Hesap",
            "email": "demo@avukatimdan.test",
            "role": "lawyer",
            "phone": "+90 555 000 0000",
            "avatar_url": "https://images.unsplash.com/photo-1556157382-97eda2d62296?w=400",
            "demo_mode": True,
        },
        "stats": {"pending": 3, "confirmed": 7, "completed": 24, "today": 2, "earnings": 86000},
        "clients": [
            {"id": "c1", "name": "Ahmet Yılmaz", "case_type": "İş Hukuku", "avatar": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200"},
            {"id": "c2", "name": "Ayşe Demir", "case_type": "Aile Hukuku", "avatar": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200"},
            {"id": "c3", "name": "Mehmet Çelik", "case_type": "Tüketici", "avatar": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200"},
        ],
        "appointments": [
            {"id": "a1", "title": "Boşanma istişaresi", "client": "Ayşe Demir", "at": "2026-05-20T14:00:00Z", "status": "confirmed"},
            {"id": "a2", "title": "İş davası ön görüşme", "client": "Ahmet Yılmaz", "at": "2026-05-21T10:30:00Z", "status": "pending"},
        ],
        "cases": [
            {"id": "k1", "title": "Yılmaz vs ABC AŞ", "type": "İş Hukuku", "status": "open", "next": "2026-06-12"},
            {"id": "k2", "title": "Demir Boşanma", "type": "Aile", "status": "hearing", "next": "2026-05-30"},
        ],
    }


@demo_router.get("/data/client")
async def demo_client_data():
    return {
        "user": {
            "id": "demo-client",
            "full_name": "Demo Müvekkil",
            "email": "demo-muvekkil@avukatimdan.test",
            "role": "client",
            "phone": "+90 555 111 2233",
            "avatar_url": None,
            "demo_mode": True,
        },
        "active_cases": [
            {"id": "k1", "title": "İşten Çıkarılma Davası", "lawyer": "Av. Zeynep Kaya", "status": "open", "next": "2026-06-12"},
        ],
        "requests": [
            {"id": "r1", "topic": "Kira sözleşmesi danışmanlık", "status": "pending"},
        ],
        "payments": [
            {"id": "p1", "amount": 2500, "for": "İlk görüşme", "lawyer": "Av. Zeynep Kaya", "date": "2026-05-01", "status": "succeeded"},
        ],
    }
