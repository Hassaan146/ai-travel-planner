"""Billing and usage endpoint tests (SAAS_SPEC §5, §6).

Covers:
- GET /api/plans  (public)
- GET /api/usage  (auth required)
- POST /api/billing/subscribe  (upgrades plan, creates invoice)
- POST /api/billing/cancel     (downgrades to free)
- GET  /api/billing/subscription
- GET  /api/billing/invoices
- Plan enforcement: free user blocked on the 11th run with 402.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.repositories.account_factory import get_account_repository


@pytest.fixture(scope="module")
def tc():
    return TestClient(app)


# ---- auth helpers ----

def _register(tc: TestClient, email: str, password: str = "Test1234!", name: str = "T") -> dict:
    res = tc.post("/api/auth/register", json={"email": email, "password": password, "full_name": name})
    assert res.status_code == 200, res.text
    return res.json()


def _login(tc: TestClient, email: str, password: str = "Test1234!") -> str:
    res = tc.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ============================================================
# Plans (public)
# ============================================================

def test_plans_returns_free_and_pro(tc):
    res = tc.get("/api/plans")
    assert res.status_code == 200
    plans = res.json()
    plan_names = {p["plan"] for p in plans}
    assert "free" in plan_names
    assert "pro" in plan_names


def test_plans_prices_match_config(tc):
    from app.core.config import settings
    res = tc.get("/api/plans")
    for p in res.json():
        assert p["price_usd"] == settings.plan_prices_usd[p["plan"]]


def test_plans_limits_match_config(tc):
    from app.core.config import settings
    res = tc.get("/api/plans")
    for p in res.json():
        assert p["daily_limit"] == settings.plan_limits[p["plan"]]


def test_plans_have_features_list(tc):
    res = tc.get("/api/plans")
    for p in res.json():
        assert isinstance(p["features"], list)
        assert len(p["features"]) > 0


def test_plans_no_auth_required(tc):
    """Plans are public — no token needed."""
    res = tc.get("/api/plans")
    assert res.status_code == 200


# ============================================================
# Usage
# ============================================================

def test_usage_requires_auth(tc):
    res = tc.get("/api/usage")
    assert res.status_code == 401


def test_usage_returns_snapshot(tc):
    data = _register(tc, "usage_snap@example.com")
    token = data["token"]
    res = tc.get("/api/usage", headers=_auth(token))
    assert res.status_code == 200
    snap = res.json()
    assert snap["plan"] == "free"
    assert snap["limit"] == 10
    assert snap["used"] == 0
    assert snap["remaining"] == 10
    assert "resets_at" in snap


# ============================================================
# Billing — subscribe
# ============================================================

def test_subscribe_requires_auth(tc):
    res = tc.post("/api/billing/subscribe", json={"plan": "pro"})
    assert res.status_code == 401


def test_subscribe_upgrades_plan_and_creates_invoice(tc):
    data = _register(tc, "sub_upgrade@example.com")
    token = data["token"]
    headers = _auth(token)

    res = tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["subscription"]["plan"] == "pro"
    assert body["subscription"]["status"] == "active"
    assert body["invoice"]["plan"] == "pro"
    assert body["invoice"]["status"] == "paid"
    assert body["invoice"]["amount_usd"] == 19
    assert body["user"]["plan"] == "pro"


def test_subscribe_sets_provider_ref(tc):
    data = _register(tc, "sub_provref@example.com")
    token = data["token"]
    res = tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=_auth(token))
    body = res.json()
    assert body["subscription"]["provider_ref"] is not None
    assert body["subscription"]["provider"] == "simulated"


def test_subscribe_invoice_appears_in_list(tc):
    data = _register(tc, "sub_invoice_list@example.com")
    token = data["token"]
    headers = _auth(token)

    tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=headers)
    res = tc.get("/api/billing/invoices", headers=headers)
    assert res.status_code == 200
    invoices = res.json()
    assert len(invoices) >= 1
    assert invoices[0]["plan"] == "pro"


# ============================================================
# Billing — cancel
# ============================================================

def test_cancel_requires_auth(tc):
    res = tc.post("/api/billing/cancel")
    assert res.status_code == 401


def test_cancel_marks_subscription_canceled_and_downgrades(tc):
    data = _register(tc, "cancel_me@example.com")
    token = data["token"]
    headers = _auth(token)

    # First subscribe to pro.
    tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=headers)

    # Then cancel.
    res = tc.post("/api/billing/cancel", headers=headers)
    assert res.status_code == 200, res.text
    sub = res.json()
    assert sub["status"] == "canceled"

    # User plan should now be free.
    me_res = tc.get("/api/auth/me", headers=headers)
    assert me_res.json()["plan"] == "free"


def test_cancel_without_active_subscription_returns_canceled_stub(tc):
    data = _register(tc, "cancel_noop@example.com")
    token = data["token"]
    res = tc.post("/api/billing/cancel", headers=_auth(token))
    assert res.status_code == 200
    assert res.json()["status"] == "canceled"


# ============================================================
# Billing — get subscription
# ============================================================

def test_get_subscription_requires_auth(tc):
    res = tc.get("/api/billing/subscription")
    assert res.status_code == 401


def test_get_subscription_returns_null_when_none(tc):
    data = _register(tc, "nosub@example.com")
    token = data["token"]
    res = tc.get("/api/billing/subscription", headers=_auth(token))
    assert res.status_code == 200
    assert res.json() is None


def test_get_subscription_returns_active_after_subscribe(tc):
    data = _register(tc, "getsub@example.com")
    token = data["token"]
    headers = _auth(token)
    tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=headers)
    res = tc.get("/api/billing/subscription", headers=headers)
    assert res.status_code == 200
    assert res.json()["status"] == "active"
    assert res.json()["plan"] == "pro"


# ============================================================
# Billing — invoices
# ============================================================

def test_invoices_requires_auth(tc):
    res = tc.get("/api/billing/invoices")
    assert res.status_code == 401


def test_invoices_empty_for_new_user(tc):
    data = _register(tc, "noinvoice@example.com")
    token = data["token"]
    res = tc.get("/api/billing/invoices", headers=_auth(token))
    assert res.status_code == 200
    assert res.json() == []


# ============================================================
# Plan enforcement — the key B2C gate
# ============================================================

def _make_travel_request(tc: TestClient) -> str:
    """Create a travel request and return its id."""
    payload = {
        "email": "test@example.com",
        "passport_country": "Pakistan",
        "budget_min": 1000,
        "budget_max": 2000,
        "budget_flexibility": "plus_10",
        "local_currency": "PKR",
        "preferred_continents": ["Asia"],
        "interests": ["historic"],
        "priority_weights": {"security": 0.25, "budget_fit": 0.2, "visa_ease": 0.15},
        "travel_month": "September",
    }
    res = tc.post("/api/travel-requests", json=payload)
    assert res.status_code == 200, res.text
    return res.json()["id"]


def test_run_requires_auth(tc):
    rid = _make_travel_request(tc)
    res = tc.post(f"/api/recommendations/run/{rid}")
    assert res.status_code == 401


def test_usage_increments_after_run(tc):
    data = _register(tc, "usage_inc@example.com")
    token = data["token"]
    headers = _auth(token)

    rid = _make_travel_request(tc)

    before = tc.get("/api/usage", headers=headers).json()
    tc.post(f"/api/recommendations/run/{rid}", headers=headers)
    after = tc.get("/api/usage", headers=headers).json()

    assert after["used"] == before["used"] + 1
    assert after["remaining"] == before["remaining"] - 1


def test_free_plan_blocked_after_10_runs(tc):
    """Free plan allows 10 runs/day; the 11th must return 402."""
    from app.core.config import settings
    from app.repositories.account_factory import get_account_repository
    from datetime import UTC, datetime

    data = _register(tc, "limit_block@example.com")
    token = data["token"]
    headers = _auth(token)

    # Retrieve the user id from the token.
    user_info = tc.get("/api/auth/me", headers=headers).json()
    from uuid import UUID
    user_id = UUID(user_info["id"])

    # Directly pre-fill usage to the limit so we don't need 10 real LLM calls.
    repo = get_account_repository()
    today = datetime.now(UTC).strftime("%Y-%m-%d")
    limit = settings.plan_limits["free"]  # 10
    for _ in range(limit):
        repo.increment_usage(user_id, today)

    # The 11th attempt (0-based: first call after limit is filled) must be blocked.
    rid = _make_travel_request(tc)
    res = tc.post(f"/api/recommendations/run/{rid}", headers=headers)
    assert res.status_code == 402, res.text
    assert "limit" in res.json()["error"].lower() or "upgrade" in res.json()["error"].lower()


def test_pro_plan_not_blocked_at_11_runs(tc):
    """Pro plan has 200 runs/day — should not be blocked at 11."""
    from app.core.config import settings
    from app.repositories.account_factory import get_account_repository
    from datetime import UTC, datetime

    data = _register(tc, "pro_no_block@example.com")
    token = data["token"]
    headers = _auth(token)

    # Upgrade to pro.
    tc.post("/api/billing/subscribe", json={"plan": "pro"}, headers=headers)

    user_info = tc.get("/api/auth/me", headers=headers).json()
    from uuid import UUID
    user_id = UUID(user_info["id"])

    # Pre-fill to 11 (above free limit but well below pro limit of 200).
    repo = get_account_repository()
    today = datetime.now(UTC).strftime("%Y-%m-%d")
    for _ in range(11):
        repo.increment_usage(user_id, today)

    rid = _make_travel_request(tc)
    res = tc.post(f"/api/recommendations/run/{rid}", headers=headers)
    # Pro user should NOT be blocked (200 limit).
    assert res.status_code == 200, res.text
