"""
Backend regression tests for Avukatımdan API.
Covers: auth, lawyers, cases, verification, 2FA, admin, subscriptions,
iyzico, AI endpoints, lawyer earnings, demo data.
"""
import os
import time
import uuid

import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://241466f8-7d80-4948-9c4e-c7516b9212ff.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
ADMIN_KEY = "admin-secret-change-me-1234567890"

SEEDED_LAWYER_EMAIL = "elif.demir@avukatimdan.test"
SEEDED_LAWYER_PWD = "test1234"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def lawyer_token(session):
    r = session.post(f"{API}/auth/login", json={"email": SEEDED_LAWYER_EMAIL, "password": SEEDED_LAWYER_PWD})
    assert r.status_code == 200, f"lawyer login failed: {r.status_code} {r.text}"
    data = r.json()
    return data["access_token"], data["user"]


@pytest.fixture(scope="session")
def client_token(session):
    email = f"testclient{uuid.uuid4().hex[:8]}@example.com"
    r = session.post(f"{API}/auth/register", json={
        "email": email,
        "password": "test1234",
        "full_name": "Test Client",
        "role": "client",
    })
    assert r.status_code == 200, f"client register failed: {r.text}"
    data = r.json()
    return data["access_token"], data["user"]


def _auth(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ── Health
def test_health(session):
    r = session.get(f"{API}/health")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ── Auth
class TestAuth:
    def test_register_client(self, session):
        email = f"reg_{uuid.uuid4().hex[:8]}@test.com"
        r = session.post(f"{API}/auth/register", json={
            "email": email, "password": "test1234", "full_name": "Reg Client", "role": "client"
        })
        assert r.status_code == 200
        body = r.json()
        assert body["user"]["email"] == email
        assert body["user"]["role"] == "client"
        assert body.get("access_token")

    def test_register_lawyer(self, session):
        email = f"reglaw_{uuid.uuid4().hex[:8]}@test.com"
        r = session.post(f"{API}/auth/register", json={
            "email": email, "password": "test1234", "full_name": "New Lawyer", "role": "lawyer"
        })
        assert r.status_code == 200
        body = r.json()
        assert body["user"]["role"] == "lawyer"

    def test_login_seeded_lawyer(self, lawyer_token):
        token, user = lawyer_token
        assert user["email"] == SEEDED_LAWYER_EMAIL
        assert user["role"] == "lawyer"


# ── Lawyers
class TestLawyers:
    def test_list_lawyers_public(self, session):
        r = session.get(f"{API}/lawyers")
        assert r.status_code == 200
        lawyers = r.json()
        assert isinstance(lawyers, list)
        assert len(lawyers) >= 8, f"expected >=8 seeded lawyers, got {len(lawyers)}"
        # validate shape
        l = lawyers[0]
        for k in ["id", "user_id", "full_name", "specializations", "city", "hourly_rate"]:
            assert k in l


# ── Cases
class TestCases:
    case_id = None

    def test_create_case_lawyer(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.post(f"{API}/cases", headers=_auth(token), json={
            "title": "TEST_Davası", "case_type": "İş Hukuku", "description": "Test dava açıklaması"
        })
        assert r.status_code == 200, r.text
        c = r.json()
        assert c["title"] == "TEST_Davası"
        assert c["status"] == "open"
        TestCases.case_id = c["id"]

    def test_list_my_cases(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.get(f"{API}/cases", headers=_auth(token))
        assert r.status_code == 200
        cases = r.json()
        assert any(c["id"] == TestCases.case_id for c in cases)

    def test_get_case_by_id(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.get(f"{API}/cases/{TestCases.case_id}", headers=_auth(token))
        assert r.status_code == 200
        assert r.json()["id"] == TestCases.case_id

    def test_patch_case(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.patch(f"{API}/cases/{TestCases.case_id}", headers=_auth(token), json={
            "status": "in_progress", "court": "İstanbul 5. İş Mahkemesi"
        })
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["status"] == "in_progress"
        assert body["court"] == "İstanbul 5. İş Mahkemesi"


# ── Verification
class TestVerification:
    def test_submit_verification(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.post(f"{API}/verification/submit", headers=_auth(token), json={
            "bar_number": "İST-23445", "bar_city": "İstanbul",
            "full_name": "Av. Elif Demir", "phone": "+905551112233",
        })
        assert r.status_code == 200, r.text
        v = r.json()
        assert v["status"] == "pending"
        TestVerification.ver_id = v["id"]

    def test_get_my_verification(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.get(f"{API}/verification/me", headers=_auth(token))
        assert r.status_code == 200
        assert r.json()["bar_number"] == "İST-23445"


# ── 2FA
class TestTwoFA:
    code = None

    def test_enable_2fa(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.post(f"{API}/2fa/enable", headers=_auth(token), json={"method": "email"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert "_demo_code" in body
        assert len(body["_demo_code"]) == 6
        TestTwoFA.code = body["_demo_code"]

    def test_verify_2fa(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.post(f"{API}/2fa/verify", headers=_auth(token), json={"code": TestTwoFA.code})
        assert r.status_code == 200, r.text
        assert r.json()["two_factor_enabled"] is True

    def test_status_2fa(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.get(f"{API}/2fa/status", headers=_auth(token))
        assert r.status_code == 200
        assert r.json()["two_factor_enabled"] is True

    def test_disable_2fa(self, session, lawyer_token):
        token, _ = lawyer_token
        r = session.post(f"{API}/2fa/disable", headers=_auth(token))
        assert r.status_code == 200
        assert r.json()["two_factor_enabled"] is False


# ── Admin
class TestAdmin:
    def test_admin_requires_key(self, session):
        r = session.get(f"{API}/admin/stats")
        assert r.status_code == 403

    def test_admin_stats(self, session):
        r = session.get(f"{API}/admin/stats", headers={"X-Admin-Key": ADMIN_KEY})
        assert r.status_code == 200, r.text
        body = r.json()
        for k in ["users_total", "lawyers", "clients", "pending_verifications"]:
            assert k in body

    def test_admin_list_pending_verifications(self, session):
        r = session.get(f"{API}/admin/verifications?status=pending",
                        headers={"X-Admin-Key": ADMIN_KEY})
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        TestAdmin.pending = items

    def test_admin_decide_approve(self, session):
        if not getattr(TestAdmin, "pending", None):
            pytest.skip("no pending verification to approve")
        ver_id = TestAdmin.pending[0]["id"]
        r = session.post(f"{API}/admin/verifications/{ver_id}/decide",
                         headers={"X-Admin-Key": ADMIN_KEY, "Content-Type": "application/json"},
                         json={"approve": True, "reviewer_note": "OK"})
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "approved"


# ── Subscriptions
def test_subscription_packages(session):
    r = session.get(f"{API}/subscriptions/packages")
    assert r.status_code == 200
    pkgs = r.json()
    assert len(pkgs) == 3
    ids = {p["id"] for p in pkgs}
    assert ids == {"starter", "pro", "enterprise"}


# ── Iyzico
class TestIyzico:
    def test_initialize_checkout(self, session, client_token):
        token, user = client_token
        r = session.post(f"{API}/iyzico/initialize", headers=_auth(token), json={
            "customer_id": user["id"],
            "customer_email": user["email"],
            "customer_name": "Test Client",
            "price": 250.0,
            "items": [{"name": "Hukuki Danışmanlık", "price": 250.0}],
            "purpose": "appointment",
        })
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["status"] == "success"
        assert body["checkout_form_token"]
        assert body["payment_page_url"].startswith("http")

    def test_callback_html(self, session):
        r = session.get(f"{API}/iyzico/callback?token=abc123")
        assert r.status_code == 200
        assert "text/html" in r.headers.get("content-type", "")
        assert "abc123" in r.text


# ── AI endpoints (slow, 10-30s)
class TestAI:
    def test_ai_templates(self, session):
        r = session.get(f"{API}/ai/templates")
        assert r.status_code == 200
        items = r.json()
        assert len(items) == 12

    def test_ai_petition(self, session):
        r = session.post(f"{API}/ai/petition", json={
            "template": "tüketici şikayet",
            "facts": "Aldığım ürün ayıplı çıktı, iade kabul edilmiyor.",
            "petitioner_name": "Test Müşteri",
            "respondent_name": "ABC Ltd. Şti.",
            "court": "Tüketici Hakem Heyeti",
        }, timeout=120)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("content")
        # Verify Turkish content
        assert any(t in body["content"].lower() for t in ["dilekçe", "konu", "talep", "açıklama"])

    def test_ai_chat(self, session):
        sid = f"test-{uuid.uuid4().hex[:8]}"
        r1 = session.post(f"{API}/ai/chat", json={
            "session_id": sid, "message": "İşten haksız çıkarıldım, ne yapmalıyım?",
            "role_context": "client",
        }, timeout=120)
        assert r1.status_code == 200, r1.text
        assert r1.json()["session_id"] == sid
        # turn 2 (multi-turn)
        r2 = session.post(f"{API}/ai/chat", json={
            "session_id": sid, "message": "Kıdem tazminatı için ne süre var?",
            "role_context": "client",
        }, timeout=120)
        assert r2.status_code == 200
        assert r2.json().get("content")

    def test_ai_case_law(self, session):
        r = session.post(f"{API}/ai/case-law", json={
            "query": "işçi kıdem tazminatı zamanaşımı", "legal_area": "İş Hukuku",
            "max_results": 2,
        }, timeout=120)
        assert r.status_code == 200, r.text
        assert "yargıtay" in r.json()["content"].lower() or "karar" in r.json()["content"].lower()

    def test_ai_contract_analysis(self, session):
        r = session.post(f"{API}/ai/contract-analysis", json={
            "contract_text": "Bu bir kira sözleşmesidir. Kiracı her ay 5000 TL ödeyecektir. Depozito 10000 TL'dir.",
            "perspective": "balanced",
        }, timeout=120)
        assert r.status_code == 200, r.text
        assert r.json().get("content")


# ── Lawyer earnings
def test_lawyer_earnings(session, lawyer_token):
    token, _ = lawyer_token
    r = session.get(f"{API}/lawyer/earnings", headers=_auth(token))
    assert r.status_code == 200, r.text
    body = r.json()
    assert "weeks" in body
    assert "total_period" in body


def test_lawyer_earnings_forbids_client(session, client_token):
    token, _ = client_token
    r = session.get(f"{API}/lawyer/earnings", headers=_auth(token))
    assert r.status_code == 403


# ── Demo public endpoints
def test_demo_lawyer(session):
    r = session.get(f"{API}/demo/data/lawyer")
    assert r.status_code == 200
    body = r.json()
    assert body["user"]["role"] == "lawyer"
    assert len(body["clients"]) > 0


def test_demo_client(session):
    r = session.get(f"{API}/demo/data/client")
    assert r.status_code == 200
    body = r.json()
    assert body["user"]["role"] == "client"
