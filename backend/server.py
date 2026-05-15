"""
Avukatımdan – Mobile Backend
FastAPI + MongoDB + JWT (bcrypt) auth.
Routes prefixed with /api (Kubernetes ingress requirement).
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Literal, Optional
import logging
import os
import uuid

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from pydantic import BaseModel, Field, field_validator
from dotenv import load_dotenv
import re

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def _validate_email(v: str) -> str:
    v = v.strip().lower()
    if not EMAIL_RE.match(v):
        raise ValueError("Geçersiz e-posta")
    return v

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ──────────────────────────────────────────────────────────────────────────────
# Config
# ──────────────────────────────────────────────────────────────────────────────
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ.get("JWT_SECRET", "avukatimdan-dev-secret-change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 14

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)
security = HTTPBearer(auto_error=False)

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("avukatimdan")

app = FastAPI(title="Avukatımdan API")
api = APIRouter(prefix="/api")

# Make db accessible to other routers via request.app.state.db
app.state.db = db


# ──────────────────────────────────────────────────────────────────────────────
# Models
# ──────────────────────────────────────────────────────────────────────────────
Role = Literal["client", "lawyer"]
AppointmentStatus = Literal["pending", "confirmed", "completed", "cancelled"]


class UserBase(BaseModel):
    email: str
    full_name: str
    role: Role

    _v = field_validator("email")(lambda cls, v: _validate_email(v))


class UserCreate(UserBase):
    password: str
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str

    _v = field_validator("email")(lambda cls, v: _validate_email(v))


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: Role
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LawyerProfile(BaseModel):
    id: str
    user_id: str
    full_name: str
    bio: str
    specializations: List[str]
    city: str
    years_experience: int
    hourly_rate: int  # TRY
    rating: float
    review_count: int
    avatar_url: str
    bar_number: Optional[str] = None
    languages: List[str] = ["Türkçe"]
    verified: bool = True


class LawyerProfileUpdate(BaseModel):
    bio: Optional[str] = None
    specializations: Optional[List[str]] = None
    city: Optional[str] = None
    years_experience: Optional[int] = None
    hourly_rate: Optional[int] = None
    avatar_url: Optional[str] = None
    bar_number: Optional[str] = None
    languages: Optional[List[str]] = None


class AppointmentCreate(BaseModel):
    lawyer_id: str
    scheduled_at: datetime
    consultation_type: Literal["online", "office"] = "online"
    notes: Optional[str] = None


class Appointment(BaseModel):
    id: str
    client_id: str
    lawyer_id: str
    client_name: str
    lawyer_name: str
    lawyer_avatar: Optional[str] = None
    scheduled_at: datetime
    consultation_type: str
    status: AppointmentStatus
    fee: int
    notes: Optional[str] = None
    created_at: datetime


class AppointmentStatusUpdate(BaseModel):
    status: AppointmentStatus


class MessageCreate(BaseModel):
    receiver_id: str
    text: str


class Message(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    receiver_id: str
    text: str
    created_at: datetime
    read: bool = False


class ConversationSummary(BaseModel):
    user_id: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Role
    last_message: Optional[str] = None
    last_at: Optional[datetime] = None
    unread: int = 0


class Notification(BaseModel):
    id: str
    user_id: str
    title: str
    body: str
    type: str
    read: bool = False
    created_at: datetime


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def hash_password(p: str) -> str:
    return pwd_context.hash(p)


def verify_password(p: str, h: str) -> bool:
    try:
        return pwd_context.verify(p, h)
    except Exception:
        return False


def create_token(user_id: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS)
    payload = {"sub": user_id, "role": role, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def now() -> datetime:
    return datetime.now(timezone.utc)


def conv_id(a: str, b: str) -> str:
    return "::".join(sorted([a, b]))


def strip_internal(doc: dict) -> dict:
    if doc is None:
        return doc
    doc.pop("_id", None)
    doc.pop("hashed_password", None)
    return doc


async def get_current_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> dict:
    if creds is None:
        raise HTTPException(401, "Yetkilendirme gerekli")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
    except JWTError:
        raise HTTPException(401, "Geçersiz token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(401, "Kullanıcı bulunamadı")
    return user


def require_role(*roles: Role):
    async def dep(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(403, f"Bu işlem yalnızca {', '.join(roles)} için.")
        return user

    return dep


# ──────────────────────────────────────────────────────────────────────────────
# Auth
# ──────────────────────────────────────────────────────────────────────────────
@api.post("/auth/register", response_model=AuthResponse)
async def register(payload: UserCreate):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Bu e-posta zaten kayıtlı")

    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "full_name": payload.full_name,
        "role": payload.role,
        "phone": payload.phone,
        "avatar_url": None,
        "hashed_password": hash_password(payload.password),
        "created_at": now(),
    }
    await db.users.insert_one(user_doc)

    # Auto-create a lawyer profile if registering as lawyer
    if payload.role == "lawyer":
        lp = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "full_name": payload.full_name,
            "bio": "Profilinizi tamamlayın.",
            "specializations": ["Genel Hukuk"],
            "city": "İstanbul",
            "years_experience": 0,
            "hourly_rate": 1500,
            "rating": 0.0,
            "review_count": 0,
            "avatar_url": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
            "bar_number": None,
            "languages": ["Türkçe"],
            "verified": False,
        }
        await db.lawyer_profiles.insert_one(lp)

    token = create_token(user_id, payload.role)
    user_out = UserOut(**strip_internal(user_doc))
    return AuthResponse(access_token=token, user=user_out)


@api.post("/auth/login", response_model=AuthResponse)
async def login(payload: UserLogin):
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["hashed_password"]):
        raise HTTPException(401, "E-posta veya şifre hatalı")
    token = create_token(user["id"], user["role"])
    user_out = UserOut(**strip_internal(dict(user)))
    return AuthResponse(access_token=token, user=user_out)


@api.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return UserOut(**strip_internal(dict(user)))


# ──────────────────────────────────────────────────────────────────────────────
# Lawyers
# ──────────────────────────────────────────────────────────────────────────────
@api.get("/lawyers", response_model=List[LawyerProfile])
async def list_lawyers(
    city: Optional[str] = None,
    specialization: Optional[str] = None,
    q: Optional[str] = None,
    min_rating: Optional[float] = None,
    sort: Optional[str] = Query(default="rating", description="rating|price_asc|price_desc"),
):
    query: dict = {}
    if city:
        query["city"] = city
    if specialization:
        query["specializations"] = {"$elemMatch": {"$regex": specialization, "$options": "i"}}
    if q:
        query["$or"] = [
            {"full_name": {"$regex": q, "$options": "i"}},
            {"bio": {"$regex": q, "$options": "i"}},
            {"specializations": {"$elemMatch": {"$regex": q, "$options": "i"}}},
        ]
    if min_rating is not None:
        query["rating"] = {"$gte": min_rating}

    sort_field, direction = "rating", -1
    if sort == "price_asc":
        sort_field, direction = "hourly_rate", 1
    elif sort == "price_desc":
        sort_field, direction = "hourly_rate", -1

    cursor = db.lawyer_profiles.find(query, {"_id": 0}).sort(sort_field, direction).limit(100)
    return [LawyerProfile(**d) async for d in cursor]


@api.get("/lawyers/me", response_model=LawyerProfile)
async def my_lawyer_profile(user: dict = Depends(require_role("lawyer"))):
    lp = await db.lawyer_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    if not lp:
        raise HTTPException(404, "Avukat profili bulunamadı")
    return LawyerProfile(**lp)


@api.patch("/lawyers/me", response_model=LawyerProfile)
async def update_my_lawyer_profile(
    payload: LawyerProfileUpdate, user: dict = Depends(require_role("lawyer"))
):
    update = {k: v for k, v in payload.dict().items() if v is not None}
    if update:
        await db.lawyer_profiles.update_one({"user_id": user["id"]}, {"$set": update})
    lp = await db.lawyer_profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    return LawyerProfile(**lp)


@api.get("/lawyers/{lawyer_id}", response_model=LawyerProfile)
async def get_lawyer(lawyer_id: str):
    lp = await db.lawyer_profiles.find_one({"id": lawyer_id}, {"_id": 0})
    if not lp:
        raise HTTPException(404, "Avukat bulunamadı")
    return LawyerProfile(**lp)


# ──────────────────────────────────────────────────────────────────────────────
# Appointments
# ──────────────────────────────────────────────────────────────────────────────
@api.post("/appointments", response_model=Appointment)
async def create_appointment(
    payload: AppointmentCreate, user: dict = Depends(require_role("client"))
):
    lp = await db.lawyer_profiles.find_one({"id": payload.lawyer_id}, {"_id": 0})
    if not lp:
        raise HTTPException(404, "Avukat bulunamadı")

    appt = {
        "id": str(uuid.uuid4()),
        "client_id": user["id"],
        "lawyer_id": lp["user_id"],
        "client_name": user["full_name"],
        "lawyer_name": lp["full_name"],
        "lawyer_avatar": lp.get("avatar_url"),
        "scheduled_at": payload.scheduled_at,
        "consultation_type": payload.consultation_type,
        "status": "pending",
        "fee": lp["hourly_rate"],
        "notes": payload.notes,
        "created_at": now(),
    }
    await db.appointments.insert_one(appt)
    # Notify lawyer
    await db.notifications.insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": lp["user_id"],
            "title": "Yeni Randevu Talebi",
            "body": f"{user['full_name']} sizden randevu talep etti.",
            "type": "appointment",
            "read": False,
            "created_at": now(),
        }
    )
    return Appointment(**strip_internal(appt))


@api.get("/appointments", response_model=List[Appointment])
async def list_my_appointments(
    status_f: Optional[AppointmentStatus] = Query(default=None, alias="status"),
    user: dict = Depends(get_current_user),
):
    key = "client_id" if user["role"] == "client" else "lawyer_id"
    query: dict = {key: user["id"]}
    if status_f:
        query["status"] = status_f
    cursor = db.appointments.find(query, {"_id": 0}).sort("scheduled_at", 1)
    return [Appointment(**d) async for d in cursor]


@api.patch("/appointments/{appt_id}", response_model=Appointment)
async def update_appointment(
    appt_id: str,
    payload: AppointmentStatusUpdate,
    user: dict = Depends(get_current_user),
):
    appt = await db.appointments.find_one({"id": appt_id}, {"_id": 0})
    if not appt:
        raise HTTPException(404, "Randevu bulunamadı")
    if user["id"] not in (appt["client_id"], appt["lawyer_id"]):
        raise HTTPException(403, "Bu randevu sizin değil")
    await db.appointments.update_one({"id": appt_id}, {"$set": {"status": payload.status}})
    other_id = appt["lawyer_id"] if user["id"] == appt["client_id"] else appt["client_id"]
    await db.notifications.insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": other_id,
            "title": "Randevu Durumu Güncellendi",
            "body": f"Randevu durumu: {payload.status}",
            "type": "appointment",
            "read": False,
            "created_at": now(),
        }
    )
    appt["status"] = payload.status
    return Appointment(**appt)


# ──────────────────────────────────────────────────────────────────────────────
# Messaging
# ──────────────────────────────────────────────────────────────────────────────
@api.post("/messages", response_model=Message)
async def send_message(payload: MessageCreate, user: dict = Depends(get_current_user)):
    if payload.receiver_id == user["id"]:
        raise HTTPException(400, "Kendinize mesaj gönderemezsiniz")
    receiver = await db.users.find_one({"id": payload.receiver_id}, {"_id": 0})
    if not receiver:
        raise HTTPException(404, "Alıcı bulunamadı")
    msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id(user["id"], payload.receiver_id),
        "sender_id": user["id"],
        "receiver_id": payload.receiver_id,
        "text": payload.text,
        "created_at": now(),
        "read": False,
    }
    await db.messages.insert_one(msg)
    return Message(**strip_internal(msg))


@api.get("/messages/{other_user_id}", response_model=List[Message])
async def list_messages(other_user_id: str, user: dict = Depends(get_current_user)):
    cid = conv_id(user["id"], other_user_id)
    cursor = db.messages.find({"conversation_id": cid}, {"_id": 0}).sort("created_at", 1)
    msgs = [Message(**d) async for d in cursor]
    # mark as read
    await db.messages.update_many(
        {"conversation_id": cid, "receiver_id": user["id"], "read": False},
        {"$set": {"read": True}},
    )
    return msgs


@api.get("/conversations", response_model=List[ConversationSummary])
async def list_conversations(user: dict = Depends(get_current_user)):
    pipeline = [
        {"$match": {"$or": [{"sender_id": user["id"]}, {"receiver_id": user["id"]}]}},
        {"$sort": {"created_at": -1}},
        {
            "$group": {
                "_id": "$conversation_id",
                "last_message": {"$first": "$text"},
                "last_at": {"$first": "$created_at"},
                "sender_id": {"$first": "$sender_id"},
                "receiver_id": {"$first": "$receiver_id"},
            }
        },
    ]
    convs = await db.messages.aggregate(pipeline).to_list(length=100)
    result: List[ConversationSummary] = []
    for c in convs:
        other_id = c["receiver_id"] if c["sender_id"] == user["id"] else c["sender_id"]
        other = await db.users.find_one({"id": other_id}, {"_id": 0})
        if not other:
            continue
        unread = await db.messages.count_documents(
            {"conversation_id": c["_id"], "receiver_id": user["id"], "read": False}
        )
        avatar = other.get("avatar_url")
        if not avatar and other.get("role") == "lawyer":
            lp = await db.lawyer_profiles.find_one({"user_id": other_id}, {"_id": 0})
            if lp:
                avatar = lp.get("avatar_url")
        result.append(
            ConversationSummary(
                user_id=other_id,
                full_name=other["full_name"],
                avatar_url=avatar,
                role=other["role"],
                last_message=c["last_message"],
                last_at=c["last_at"],
                unread=unread,
            )
        )
    result.sort(key=lambda x: x.last_at or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return result


# ──────────────────────────────────────────────────────────────────────────────
# Notifications
# ──────────────────────────────────────────────────────────────────────────────
@api.get("/notifications", response_model=List[Notification])
async def list_notifications(user: dict = Depends(get_current_user)):
    cursor = (
        db.notifications.find({"user_id": user["id"]}, {"_id": 0})
        .sort("created_at", -1)
        .limit(100)
    )
    return [Notification(**d) async for d in cursor]


@api.post("/notifications/mark-read")
async def mark_notifications_read(user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": user["id"], "read": False}, {"$set": {"read": True}}
    )
    return {"ok": True}


# ──────────────────────────────────────────────────────────────────────────────
# Stats (lawyer dashboard)
# ──────────────────────────────────────────────────────────────────────────────
@api.get("/lawyer/stats")
async def lawyer_stats(user: dict = Depends(require_role("lawyer"))):
    today_start = now().replace(hour=0, minute=0, second=0, microsecond=0)
    pending = await db.appointments.count_documents(
        {"lawyer_id": user["id"], "status": "pending"}
    )
    confirmed = await db.appointments.count_documents(
        {"lawyer_id": user["id"], "status": "confirmed"}
    )
    completed = await db.appointments.count_documents(
        {"lawyer_id": user["id"], "status": "completed"}
    )
    today = await db.appointments.count_documents(
        {
            "lawyer_id": user["id"],
            "scheduled_at": {"$gte": today_start, "$lt": today_start + timedelta(days=1)},
        }
    )
    earnings_pipeline = [
        {"$match": {"lawyer_id": user["id"], "status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$fee"}}},
    ]
    res = await db.appointments.aggregate(earnings_pipeline).to_list(length=1)
    earnings = res[0]["total"] if res else 0
    return {
        "pending": pending,
        "confirmed": confirmed,
        "completed": completed,
        "today": today,
        "earnings": earnings,
    }


# ──────────────────────────────────────────────────────────────────────────────
# Seed
# ──────────────────────────────────────────────────────────────────────────────
SEED_LAWYERS = [
    {
        "full_name": "Av. Elif Demir",
        "bio": "Aile ve miras hukuku alanında 12 yıllık deneyim. İstanbul Barosu sicilli.",
        "specializations": ["Aile Hukuku", "Miras Hukuku", "Boşanma"],
        "city": "İstanbul",
        "years_experience": 12,
        "hourly_rate": 2500,
        "rating": 4.9,
        "review_count": 184,
        "avatar_url": "https://images.unsplash.com/photo-1662104935883-e9dd0619eaba?w=400",
        "bar_number": "İST-23445",
    },
    {
        "full_name": "Av. Mehmet Yılmaz",
        "bio": "Ceza hukuku uzmanı. Yargıtay nezdinde yüzlerce dosya temsili.",
        "specializations": ["Ceza Hukuku", "Trafik Suçları"],
        "city": "Ankara",
        "years_experience": 18,
        "hourly_rate": 3200,
        "rating": 4.8,
        "review_count": 256,
        "avatar_url": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
        "bar_number": "ANK-12889",
    },
    {
        "full_name": "Av. Zeynep Kaya",
        "bio": "İş ve sosyal güvenlik hukuku. İşçi haklarında uzman.",
        "specializations": ["İş Hukuku", "Sosyal Güvenlik"],
        "city": "İzmir",
        "years_experience": 9,
        "hourly_rate": 2000,
        "rating": 4.7,
        "review_count": 92,
        "avatar_url": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400",
        "bar_number": "İZM-7765",
    },
    {
        "full_name": "Av. Burak Şahin",
        "bio": "Ticaret hukuku ve şirketler hukukunda 15 yıl deneyim.",
        "specializations": ["Ticaret Hukuku", "Şirketler Hukuku", "KVKK"],
        "city": "İstanbul",
        "years_experience": 15,
        "hourly_rate": 4000,
        "rating": 4.9,
        "review_count": 312,
        "avatar_url": "https://images.unsplash.com/photo-1556157382-97eda2d62296?w=400",
        "bar_number": "İST-19920",
    },
    {
        "full_name": "Av. Ayşe Çelik",
        "bio": "Gayrimenkul ve kira hukuku uzmanı. Tapu işlemlerinde danışmanlık.",
        "specializations": ["Gayrimenkul Hukuku", "Kira Hukuku"],
        "city": "Bursa",
        "years_experience": 7,
        "hourly_rate": 1800,
        "rating": 4.6,
        "review_count": 68,
        "avatar_url": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400",
        "bar_number": "BUR-4421",
    },
    {
        "full_name": "Av. Caner Aksoy",
        "bio": "Tüketici hakları ve sigorta hukuku. Hızlı çözüm odaklı.",
        "specializations": ["Tüketici Hukuku", "Sigorta Hukuku"],
        "city": "Antalya",
        "years_experience": 6,
        "hourly_rate": 1500,
        "rating": 4.5,
        "review_count": 54,
        "avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
        "bar_number": "ANT-3318",
    },
    {
        "full_name": "Av. Selin Aydın",
        "bio": "Fikri mülkiyet, marka ve patent hukuku uzmanı.",
        "specializations": ["Fikri Mülkiyet", "Marka & Patent"],
        "city": "İstanbul",
        "years_experience": 10,
        "hourly_rate": 3500,
        "rating": 4.8,
        "review_count": 121,
        "avatar_url": "https://images.unsplash.com/photo-1593104547489-5cfb3839a3b5?w=400",
        "bar_number": "İST-21100",
    },
    {
        "full_name": "Av. Emre Doğan",
        "bio": "İdare hukuku ve vergi hukuku. Kamu davalarında deneyim.",
        "specializations": ["İdare Hukuku", "Vergi Hukuku"],
        "city": "Ankara",
        "years_experience": 14,
        "hourly_rate": 2800,
        "rating": 4.7,
        "review_count": 143,
        "avatar_url": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400",
        "bar_number": "ANK-15670",
    },
]


@app.on_event("startup")
async def seed_if_empty():
    if await db.lawyer_profiles.count_documents({}) > 0:
        logger.info("Lawyers already seeded.")
        return
    logger.info("Seeding %d lawyers …", len(SEED_LAWYERS))
    for sl in SEED_LAWYERS:
        # create a user too so they can log in
        email = sl["full_name"].lower().replace("av. ", "").replace(" ", ".") + "@avukatimdan.test"
        email = email.replace("ı", "i").replace("ö", "o").replace("ç", "c").replace("ş", "s").replace("ğ", "g").replace("ü", "u")
        user_id = str(uuid.uuid4())
        await db.users.insert_one(
            {
                "id": user_id,
                "email": email,
                "full_name": sl["full_name"],
                "role": "lawyer",
                "phone": None,
                "avatar_url": sl["avatar_url"],
                "hashed_password": hash_password("test1234"),
                "created_at": now(),
            }
        )
        await db.lawyer_profiles.insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "languages": ["Türkçe"],
                "verified": True,
                **sl,
            }
        )
    logger.info("Seed complete.")


# ──────────────────────────────────────────────────────────────────────────────
# Health
# ──────────────────────────────────────────────────────────────────────────────
@api.get("/")
async def root():
    return {"app": "Avukatımdan API", "status": "ok"}


@api.get("/health")
async def health():
    return {"status": "ok", "time": now()}


# ──────────────────────────────────────────────────────────────────────────────
# Wire it all up
# ──────────────────────────────────────────────────────────────────────────────
# Mount extra modules (AI, Iyzico, Cases, Verification, 2FA, Admin, Subscriptions, Demo)
from ai_routes import router as ai_router  # noqa: E402
from iyzico_routes import router as iyzico_router  # noqa: E402
from extras_routes import (  # noqa: E402
    case_router,
    ver_router,
    twofa_router,
    admin_router,
    sub_router,
    earn_router,
    demo_router,
)

api.include_router(ai_router)
api.include_router(iyzico_router)
api.include_router(case_router)
api.include_router(ver_router)
api.include_router(twofa_router)
api.include_router(admin_router)
api.include_router(sub_router)
api.include_router(earn_router)
api.include_router(demo_router)

# Legal templates library (39k+ document templates)
from templates_routes import router as templates_router  # noqa: E402
api.include_router(templates_router)

# Lawyer workspace (clients, services, hearings, availability)
from lawyer_workspace import router as workspace_router  # noqa: E402
api.include_router(workspace_router)

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown():
    client.close()
