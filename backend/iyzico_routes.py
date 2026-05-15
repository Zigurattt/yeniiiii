"""
Avukatımdan Iyzico integration (sandbox).
Endpoints:
  POST /api/iyzico/initialize    Initialize Checkout Form, returns checkout token + URL
  POST /api/iyzico/retrieve      Retrieve payment status with token
  GET  /api/iyzico/callback      Browser callback target after payment
"""
from __future__ import annotations

import os
import uuid
import json
import logging
from datetime import datetime, timezone
from typing import List, Optional

import iyzipay
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

logger = logging.getLogger("iyzico")
router = APIRouter(prefix="/iyzico", tags=["iyzico"])

IYZICO_API_KEY = os.environ.get("IYZICO_API_KEY", "")
IYZICO_SECRET_KEY = os.environ.get("IYZICO_SECRET_KEY", "")
IYZICO_BASE_URL = os.environ.get("IYZICO_BASE_URL", "https://sandbox-api.iyzipay.com")
IYZICO_CALLBACK_URL = os.environ.get(
    "IYZICO_CALLBACK_URL",
    "https://241466f8-7d80-4948-9c4e-c7516b9212ff.preview.emergentagent.com/api/iyzico/callback",
)


def _options() -> dict:
    if not (IYZICO_API_KEY and IYZICO_SECRET_KEY):
        raise HTTPException(500, "Iyzico anahtarları tanımlı değil")
    # iyzipay uses http.client.HTTPSConnection which expects a bare hostname
    host = IYZICO_BASE_URL.replace("https://", "").replace("http://", "").rstrip("/")
    return {
        "api_key": IYZICO_API_KEY,
        "secret_key": IYZICO_SECRET_KEY,
        "base_url": host,
    }


# ── Models ────────────────────────────────────────────────────────────────────
class BasketItemIn(BaseModel):
    name: str
    price: float
    category: str = "Hukuki Hizmet"


class CheckoutInitRequest(BaseModel):
    order_id: str = Field(default_factory=lambda: f"ORD-{uuid.uuid4().hex[:10]}")
    customer_id: str
    customer_email: str
    customer_name: str
    customer_phone: str = "+905551234567"
    price: float
    paid_price: Optional[float] = None
    currency: str = "TRY"
    items: List[BasketItemIn]
    purpose: str = "appointment"  # appointment | subscription | retainer
    metadata: Optional[dict] = None


class CheckoutInitResponse(BaseModel):
    status: str
    conversation_id: str
    checkout_form_token: str
    payment_page_url: str
    order_id: str


class RetrieveRequest(BaseModel):
    token: str
    conversation_id: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────────────
@router.post("/initialize", response_model=CheckoutInitResponse)
async def init_checkout(request: Request, payload: CheckoutInitRequest):
    db = request.app.state.db
    conversation_id = str(uuid.uuid4())
    paid_price = payload.paid_price or payload.price

    basket_items = [
        {
            "id": f"ITEM_{idx}",
            "name": item.name[:64],
            "category1": item.category,
            "itemType": "VIRTUAL",
            "price": f"{item.price:.2f}",
        }
        for idx, item in enumerate(payload.items)
    ]

    # Sanitise emails: Iyzico sandbox rejects .test/.local TLDs.
    email = payload.customer_email.strip().lower()
    if email.endswith(".test") or email.endswith(".local") or "@" not in email:
        local = email.split("@", 1)[0] if "@" in email else "kullanici"
        email = f"{local}@example.com"

    # Split full name
    name_parts = payload.customer_name.strip().split(" ", 1)
    first = name_parts[0]
    last = name_parts[1] if len(name_parts) > 1 else first

    body = {
        "locale": "tr",
        "conversationId": conversation_id,
        "price": f"{payload.price:.2f}",
        "paidPrice": f"{paid_price:.2f}",
        "currency": payload.currency,
        "basketId": payload.order_id,
        "paymentGroup": "PRODUCT",
        "callbackUrl": IYZICO_CALLBACK_URL,
        "enabledInstallments": [1, 2, 3, 6, 9, 12],
        "buyer": {
            "id": payload.customer_id,
            "name": first,
            "surname": last,
            "gsmNumber": payload.customer_phone,
            "email": email,
            "identityNumber": "74300864791",  # sandbox dummy TC
            "registrationAddress": "Hizmet adresi",
            "city": "Istanbul",
            "country": "Turkey",
            "ip": "85.34.78.112",
            "zipCode": "34732",
        },
        "shippingAddress": {
            "contactName": payload.customer_name,
            "city": "Istanbul",
            "country": "Turkey",
            "address": "Hizmet adresi",
            "zipCode": "34732",
        },
        "billingAddress": {
            "contactName": payload.customer_name,
            "city": "Istanbul",
            "country": "Turkey",
            "address": "Hizmet adresi",
            "zipCode": "34732",
        },
        "basketItems": basket_items,
    }

    try:
        cf = iyzipay.CheckoutFormInitialize()
        resp = cf.create(body, _options())
        raw = resp.read().decode("utf-8") if hasattr(resp, "read") else str(resp)
        result = json.loads(raw)
    except Exception as e:
        logger.exception("Iyzico init failed")
        raise HTTPException(502, f"Iyzico bağlantı hatası: {e}")

    if result.get("status") != "success":
        logger.error("Iyzico init non-success: %s", result)
        raise HTTPException(400, result.get("errorMessage", "Iyzico initialize hatası"))

    # Store pending payment in MongoDB (audit)
    await db.payments.insert_one(
        {
            "id": f"pay_{conversation_id}",
            "order_id": payload.order_id,
            "customer_id": payload.customer_id,
            "amount": paid_price,
            "currency": payload.currency,
            "status": "pending",
            "purpose": payload.purpose,
            "conversation_id": conversation_id,
            "checkout_token": result["token"],
            "payment_page_url": result["paymentPageUrl"],
            "items": [it.dict() for it in payload.items],
            "metadata": payload.metadata or {},
            "created_at": datetime.now(timezone.utc),
            "processor_response": result,
        }
    )

    return CheckoutInitResponse(
        status="success",
        conversation_id=conversation_id,
        checkout_form_token=result["token"],
        payment_page_url=result["paymentPageUrl"],
        order_id=payload.order_id,
    )


@router.post("/retrieve")
async def retrieve_payment(request: Request, payload: RetrieveRequest):
    db = request.app.state.db
    body = {"locale": "tr", "token": payload.token}
    try:
        cf = iyzipay.CheckoutForm()
        resp = cf.retrieve(body, _options())
        raw = resp.read().decode("utf-8") if hasattr(resp, "read") else str(resp)
        result = json.loads(raw)
    except Exception as e:
        logger.exception("Iyzico retrieve failed")
        raise HTTPException(502, f"Iyzico retrieve hatası: {e}")

    pay_status = result.get("paymentStatus") or result.get("status")
    iyz_id = result.get("paymentId")

    # Update audit
    await db.payments.update_one(
        {"checkout_token": payload.token},
        {
            "$set": {
                "status": "succeeded" if pay_status == "SUCCESS" else "failed",
                "iyzico_payment_id": iyz_id,
                "processed_at": datetime.now(timezone.utc),
                "retrieve_response": result,
            }
        },
    )

    return {
        "status": result.get("status"),
        "payment_status": pay_status,
        "payment_id": iyz_id,
        "paid_price": result.get("paidPrice"),
        "currency": result.get("currency"),
        "card_brand": result.get("cardAssociation"),
        "last_four": result.get("lastFourDigits"),
        "error_message": result.get("errorMessage"),
    }


@router.api_route("/callback", methods=["GET", "POST"])
async def iyzico_callback(request: Request):
    """
    Iyzico redirects back here after payment with token. We render HTML
    that posts a message back to the WebView so the app can close & verify.
    """
    token = None
    if request.method == "POST":
        try:
            form = await request.form()
            token = form.get("token")
        except Exception:
            try:
                data = await request.json()
                token = data.get("token")
            except Exception:
                pass
    if not token:
        token = request.query_params.get("token")

    html = f"""
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <title>Ödeme Sonucu</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            background: #fafafa; padding: 32px; text-align: center; color: #0a0a0a; }}
    .card {{ background: #fff; border-radius: 16px; padding: 32px; max-width: 320px;
             margin: 64px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }}
    h1 {{ color: #7A1F2B; margin: 0 0 8px; }}
    p {{ color: #5C5C5C; }}
    code {{ background: #f3f3f3; padding: 4px 8px; border-radius: 4px; font-size: 12px; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>İşleminiz Tamamlandı</h1>
    <p>Ödeme sonucunu doğrulamak için uygulamanıza geri yönlendiriliyorsunuz.</p>
    <p><code>token: {token or 'YOK'}</code></p>
  </div>
  <script>
    try {{
      if (window.ReactNativeWebView) {{
        window.ReactNativeWebView.postMessage(JSON.stringify({{
          type: 'IYZICO_CALLBACK',
          token: {json.dumps(token or '')}
        }}));
      }}
    }} catch (e) {{}}
  </script>
</body>
</html>
"""
    return HTMLResponse(content=html, status_code=200)
