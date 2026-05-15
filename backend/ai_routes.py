"""
Avukatımdan AI module - Emergent LLM Key (Claude Sonnet 4.5 default).
Endpoints:
  - POST /api/ai/petition           Dilekçe oluştur
  - POST /api/ai/case-law           Emsal karar ara
  - POST /api/ai/contract-analysis  Sözleşme analizi
  - POST /api/ai/academic-brief     Akademik bilgi notu
  - POST /api/ai/transcript-verify  Transkript doğrulama
  - POST /api/ai/chat               Hukuki asistan (multi-turn)
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

router = APIRouter(prefix="/ai", tags=["ai"])

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
DEFAULT_PROVIDER = "anthropic"
DEFAULT_MODEL = "claude-sonnet-4-5-20250929"

LEGAL_SYSTEM = (
    "Sen Türk Hukuku alanında uzman bir hukuki asistansın. "
    "Avukatımdan platformunda çalışıyorsun. Türkçe yanıt ver. "
    "Yanıtların hem hukuki olarak doğru hem de pratik olsun. "
    "İlgili kanun maddelerine ve içtihatlara atıf yap. "
    "Her zaman 'Bu çıktı bir avukat tarafından doğrulanmalıdır.' notunu sonuna ekle."
)


def _new_chat(session_id: str, system: str = LEGAL_SYSTEM) -> LlmChat:
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "EMERGENT_LLM_KEY tanımlı değil")
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system,
    ).with_model(DEFAULT_PROVIDER, DEFAULT_MODEL)
    return chat


async def _call_llm(prompt: str, system: Optional[str] = None) -> str:
    """Call LLM with simple retry/backoff to absorb transient upstream 502s."""
    import asyncio
    last_err: Optional[Exception] = None
    for attempt in range(3):
        try:
            chat = _new_chat(session_id=f"avk-{uuid.uuid4()}", system=system or LEGAL_SYSTEM)
            return await chat.send_message(UserMessage(text=prompt))
        except Exception as e:  # noqa
            last_err = e
            msg = str(e).lower()
            if "502" in msg or "bad gateway" in msg or "rate" in msg or "timeout" in msg:
                await asyncio.sleep(1.5 * (attempt + 1))
                continue
            break
    raise HTTPException(503, f"AI servisi geçici olarak kullanılamıyor: {last_err}")


# ── Models ────────────────────────────────────────────────────────────────────
class PetitionRequest(BaseModel):
    template: str = Field(..., description="Dilekçe türü (örn: 'boşanma', 'iş davası', 'tüketici şikayet')")
    facts: str = Field(..., description="Olayların özeti")
    petitioner_name: str = ""
    respondent_name: str = ""
    court: str = ""
    extra_notes: Optional[str] = None


class CaseLawSearchRequest(BaseModel):
    query: str
    legal_area: Optional[str] = None
    max_results: int = 5


class ContractAnalysisRequest(BaseModel):
    contract_text: str
    perspective: str = Field(default="balanced", description="balanced|favor_party_a|favor_party_b")
    party_name: Optional[str] = None


class AcademicBriefRequest(BaseModel):
    topic: str
    detail_level: str = Field(default="medium", description="brief|medium|detailed")


class TranscriptVerifyRequest(BaseModel):
    transcript_text: str
    audio_summary: Optional[str] = None


class ChatRequest(BaseModel):
    session_id: str
    message: str
    role_context: Optional[str] = Field(default="lawyer", description="lawyer|client")


class AIResponse(BaseModel):
    content: str
    session_id: str
    generated_at: datetime


# ── Endpoints ─────────────────────────────────────────────────────────────────
@router.post("/petition", response_model=AIResponse)
async def generate_petition(payload: PetitionRequest):
    prompt = f"""
Aşağıdaki bilgilere dayanarak resmi bir Türk hukuk dilekçesi yaz.

Dilekçe Türü: {payload.template}
Mahkeme: {payload.court or '[Belirtilmedi]'}
Davacı/Müşteki: {payload.petitioner_name or '[Belirtilmedi]'}
Davalı/Şüpheli: {payload.respondent_name or '[Belirtilmedi]'}
Olaylar: {payload.facts}
Ek Notlar: {payload.extra_notes or '-'}

Lütfen şu yapıda hazırla:
1. Başlık (mahkeme adı)
2. Taraflar
3. Konu
4. Açıklamalar (numaralı paragraflar, ilgili kanun maddeleri ile)
5. Hukuki Sebepler
6. Hukuki Deliller
7. Netice ve Talep
8. Tarih ve İmza alanı

Resmi dil ve doğru hukuki terminoloji kullan.
"""
    content = await _call_llm(prompt)
    sid = f"petition-{uuid.uuid4()}"
    return AIResponse(content=content, session_id=sid, generated_at=datetime.now(timezone.utc))


@router.post("/case-law", response_model=AIResponse)
async def search_case_law(payload: CaseLawSearchRequest):
    prompt = f"""
Aşağıdaki hukuki konuda Türk Yargıtay ve Danıştay emsal kararlarını analiz et.

Sorgu: {payload.query}
Hukuk Alanı: {payload.legal_area or 'Genel'}

Lütfen {payload.max_results} adet ilgili emsal karar örneği üret. Her karar için:
- Karar No (örn: Yargıtay 2. HD 2023/12345)
- Daire ve Tarih
- Konu özeti
- Ana içtihat
- Uygulama ve değerlendirme

Format: Markdown başlıklarla, her karar ayrı bir blok.
"""
    content = await _call_llm(prompt)
    sid = f"caselaw-{uuid.uuid4()}"
    return AIResponse(content=content, session_id=sid, generated_at=datetime.now(timezone.utc))


@router.post("/contract-analysis", response_model=AIResponse)
async def analyze_contract(payload: ContractAnalysisRequest):
    perspective_hint = {
        "balanced": "Tarafsız analiz",
        "favor_party_a": f"{payload.party_name or 'Taraf A'} lehine analiz",
        "favor_party_b": f"{payload.party_name or 'Taraf B'} lehine analiz",
    }.get(payload.perspective, "Tarafsız analiz")

    prompt = f"""
Aşağıdaki sözleşme metnini Türk Hukuku açısından analiz et.

Analiz Perspektifi: {perspective_hint}

Sözleşme Metni:
\"\"\"
{payload.contract_text}
\"\"\"

Çıktın şu bölümleri içersin:
1. Sözleşme Türü ve Hukuki Niteliği
2. Tarafların Yükümlülükleri (özet tablo)
3. Riskli Maddeler ve Hukuki Sorunlar
4. Eksik / Sakıncalı Hükümler
5. İyileştirme / Müzakere Önerileri (madde madde)
6. Genel Risk Skoru (1-10) ve Gerekçe

Türk Borçlar Kanunu, Türk Ticaret Kanunu ve KVKK gibi ilgili mevzuata atıf yap.
"""
    content = await _call_llm(prompt)
    sid = f"contract-{uuid.uuid4()}"
    return AIResponse(content=content, session_id=sid, generated_at=datetime.now(timezone.utc))


@router.post("/academic-brief", response_model=AIResponse)
async def academic_brief(payload: AcademicBriefRequest):
    length_hint = {
        "brief": "kısa (300-500 kelime)",
        "medium": "orta (800-1200 kelime)",
        "detailed": "detaylı (1500+ kelime)",
    }.get(payload.detail_level, "orta")

    prompt = f"""
Aşağıdaki hukuki konu hakkında akademik bir bilgi notu hazırla.

Konu: {payload.topic}
Detay Seviyesi: {length_hint}

İçerik:
1. Kavramsal Çerçeve
2. Türk Hukukundaki Düzenleme (kanun maddeleri ile)
3. Doktrindeki Görüşler
4. Yargıtay/Danıştay İçtihatları
5. Karşılaştırmalı Hukuk (varsa AB / Almanya örneği)
6. Sonuç ve Öneriler
7. Kaynakça (yazar, eser, yıl formatında en az 5 referans)

Akademik dil kullan, dipnot tarzı atıf yap.
"""
    content = await _call_llm(prompt)
    sid = f"brief-{uuid.uuid4()}"
    return AIResponse(content=content, session_id=sid, generated_at=datetime.now(timezone.utc))


@router.post("/transcript-verify", response_model=AIResponse)
async def transcript_verify(payload: TranscriptVerifyRequest):
    prompt = f"""
Aşağıdaki duruşma/görüşme transkriptini analiz et ve doğrulama raporu üret.

Transkript:
\"\"\"
{payload.transcript_text}
\"\"\"

{f"Ek Ses Özeti: {payload.audio_summary}" if payload.audio_summary else ""}

Çıktın şu bölümleri içersin:
1. Genel Tutarlılık Skoru (1-10)
2. Bulgular: Çelişkili / Şüpheli İfadeler (madde madde, alıntı ile)
3. Hukuki Terminoloji Hataları
4. Olası Çeviri / Yazım Hataları
5. Duruşma Tutanağı için Düzeltme Önerileri
6. Özet Bulgu (paragraf)
"""
    content = await _call_llm(prompt)
    sid = f"transcript-{uuid.uuid4()}"
    return AIResponse(content=content, session_id=sid, generated_at=datetime.now(timezone.utc))


@router.post("/chat", response_model=AIResponse)
async def chat(payload: ChatRequest):
    role_system = LEGAL_SYSTEM
    if payload.role_context == "client":
        role_system += (
            "\nMüvekkil ile konuşuyorsun. Anlaşılır, sade dil kullan. "
            "Hukuki jargon yerine günlük dilde açıkla. "
            "Acil durumlarda mutlaka bir avukata danışmasını öner."
        )
    else:
        role_system += (
            "\nMeslektaşın bir avukat ile konuşuyorsun. "
            "Profesyonel terminoloji kullan, kanun ve içtihatlara doğrudan atıf yap."
        )

    chat_inst = _new_chat(session_id=payload.session_id, system=role_system)
    response = await chat_inst.send_message(UserMessage(text=payload.message))
    return AIResponse(
        content=response, session_id=payload.session_id, generated_at=datetime.now(timezone.utc)
    )


# ── Document templates list (static) ──────────────────────────────────────────
DOC_TEMPLATES = [
    {"id": "bosanma", "name": "Boşanma Dilekçesi", "category": "Aile Hukuku", "icon": "heart"},
    {"id": "is-davasi", "name": "İşçi Alacağı Davası", "category": "İş Hukuku", "icon": "briefcase"},
    {"id": "tuketici", "name": "Tüketici Şikayeti", "category": "Tüketici Hukuku", "icon": "shopping-bag"},
    {"id": "kira", "name": "Kira Tahliye Dilekçesi", "category": "Gayrimenkul", "icon": "home"},
    {"id": "miras", "name": "Miras Paylaşımı", "category": "Miras Hukuku", "icon": "users"},
    {"id": "icra", "name": "İcra Takip Talebi", "category": "İcra-İflas", "icon": "file-text"},
    {"id": "trafik", "name": "Trafik Kazası Tazminat", "category": "Tazminat", "icon": "alert-triangle"},
    {"id": "sirket", "name": "Şirket Kuruluş Sözleşmesi", "category": "Ticaret", "icon": "trending-up"},
    {"id": "kvkk", "name": "KVKK Aydınlatma Metni", "category": "Veri Koruma", "icon": "shield"},
    {"id": "vekaletname", "name": "Genel Vekaletname", "category": "Genel", "icon": "edit-3"},
    {"id": "ihtarname", "name": "İhtarname", "category": "Genel", "icon": "send"},
    {"id": "akademik", "name": "Akademik Görüş Yazısı", "category": "Genel", "icon": "book"},
]


@router.get("/templates")
async def list_templates():
    return DOC_TEMPLATES
