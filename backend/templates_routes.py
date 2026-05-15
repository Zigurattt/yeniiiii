"""
Avukatımdan – Legal template browser.

Serves the 39,268 lawyer document templates that were exported from the Lovable
web project (categorized by 41 specializations). Until Supabase is seeded, this
acts as the single source of truth.

Endpoints:
  GET /api/templates-lib/index                         – {total, bySpecialization}
  GET /api/templates-lib/templates?spec=...&q=...      – paginated list
  GET /api/templates-lib/templates/{id}                – single template
  GET /api/templates-lib/specializations               – names ordered by count
"""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/templates-lib", tags=["templates"])

DATA_DIR = Path(__file__).parent / "data"
INDEX_FILE = DATA_DIR / "templates.index.json"
SUMMARY_FILE = DATA_DIR / "templates.summary.json"


@lru_cache(maxsize=1)
def _index() -> dict:
    if not INDEX_FILE.exists():
        raise HTTPException(500, "templates.index.json missing")
    with INDEX_FILE.open("r", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=1)
def _summary() -> list:
    if not SUMMARY_FILE.exists():
        raise HTTPException(500, "templates.summary.json missing")
    with SUMMARY_FILE.open("r", encoding="utf-8") as f:
        return json.load(f)


# ─────────────────────────────────────────────────────────────────────────────
@router.get("/index")
async def index():
    return _index()


@router.get("/specializations")
async def specializations() -> List[dict]:
    idx = _index()
    rows = idx["bySpecialization"]
    items = [{"name": k, "count": v} for k, v in rows.items()]
    items.sort(key=lambda x: -x["count"])
    return items


@router.get("/templates")
async def list_templates(
    spec: Optional[str] = Query(default=None, description="Hukuk dalı"),
    q: Optional[str] = Query(default=None, description="Başlık araması"),
    mode: Optional[str] = Query(default=None, description="Production mode"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=30, ge=1, le=200),
):
    rows = _summary()
    if spec:
        rows = [r for r in rows if r.get("specialization") == spec]
    if mode:
        rows = [r for r in rows if r.get("productionMode") == mode]
    if q:
        ql = q.lower()
        rows = [r for r in rows if ql in r.get("title", "").lower()]
    total = len(rows)
    page = rows[offset : offset + limit]
    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "items": page,
    }


@router.get("/templates/{template_id}")
async def template_detail(template_id: str):
    for r in _summary():
        if r.get("id") == template_id:
            return r
    raise HTTPException(404, "Template not found")
