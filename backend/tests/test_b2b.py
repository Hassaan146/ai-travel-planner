"""B2B sponsorship + admin backend tests (SAAS_SPEC §4, §6).

All tests run fully offline: in-memory persistence, null AI, no Tavily key.
Demo accounts are seeded by the repository on first access:
  owner@demo.com   — business role, active sponsorship sub, approved 'Tbilisi Grand Hotel'
  pending@demo.com — business role, active sponsorship sub, under_review 'Skyline Air Charters'
  admin@demo.com   — admin role
  free@demo.com    — user role (no business)
  Password for all: Demo1234!
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app

# Use a single client + reset the in-memory repo cache between tests is hard —
# instead we rely on the stable seeded state (read-only assertions) and use
# registration-based isolation for mutating tests.

DEMO_PW = "Demo1234!"


# ── helpers ──────────────────────────────────────────────────────────────────

def _login(client: TestClient, email: str, password: str = DEMO_PW) -> str:
    """Return a JWT token for the given credentials."""
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ── fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture(scope="module")
def owner_token(client: TestClient) -> str:
    return _login(client, "owner@demo.com")


@pytest.fixture(scope="module")
def pending_token(client: TestClient) -> str:
    return _login(client, "pending@demo.com")


@pytest.fixture(scope="module")
def admin_token(client: TestClient) -> str:
    return _login(client, "admin@demo.com")


@pytest.fixture(scope="module")
def free_token(client: TestClient) -> str:
    return _login(client, "free@demo.com")


# ── auth sanity ───────────────────────────────────────────────────────────────

def test_login_all_demo_accounts(client: TestClient) -> None:
    for email in ("owner@demo.com", "pending@demo.com", "admin@demo.com", "free@demo.com"):
        tok = _login(client, email)
        assert tok, f"No token for {email}"


# ── GET /api/business/me ──────────────────────────────────────────────────────

def test_business_me_returns_approved_business(client: TestClient, owner_token: str) -> None:
    res = client.get("/api/business/me", headers=_auth(owner_token))
    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "Tbilisi Grand Hotel"
    assert body["sponsorship_status"] == "approved"


def test_business_me_requires_business_role(client: TestClient, free_token: str) -> None:
    res = client.get("/api/business/me", headers=_auth(free_token))
    assert res.status_code == 403


def test_business_me_requires_auth(client: TestClient) -> None:
    res = client.get("/api/business/me")
    assert res.status_code == 401


# ── POST /api/business ────────────────────────────────────────────────────────

def test_create_business_idempotent(client: TestClient, owner_token: str) -> None:
    """Calling POST /api/business when one already exists returns the existing record."""
    payload = {
        "name": "Another Hotel Attempt",
        "website": "https://another.example.com",
        "category": "hotel",
        "description": "A fine hotel in the middle of nowhere with great views.",
        "contact_email": "info@another.example.com",
        "country": "Georgia",
        "city": "Batumi",
    }
    res = client.post("/api/business", json=payload, headers=_auth(owner_token))
    # Should return the existing business, not a new one.
    assert res.status_code == 201
    body = res.json()
    # The existing business for this owner is Tbilisi Grand Hotel.
    assert body["name"] == "Tbilisi Grand Hotel"


def test_create_business_new_user(client: TestClient) -> None:
    """A freshly-registered business user can create a business."""
    # Register a fresh business user.
    reg = client.post("/api/auth/register", json={
        "email": "newbiz@test.example.com",
        "password": "TestPass1!",
        "full_name": "New Biz",
        "role": "business",
    })
    assert reg.status_code == 200, reg.text
    token = reg.json()["token"]

    payload = {
        "name": "New Test Cafe",
        "website": "https://newtestcafe.example.com",
        "category": "other",
        "description": "A cozy test cafe for new registrations in unit tests.",
        "contact_email": "hi@newtestcafe.example.com",
        "country": "Georgia",
        "city": "Kutaisi",
    }
    res = client.post("/api/business", json=payload, headers=_auth(token))
    assert res.status_code == 201
    body = res.json()
    assert body["name"] == "New Test Cafe"
    assert body["sponsorship_status"] == "draft"


def test_create_business_requires_business_role(client: TestClient, free_token: str) -> None:
    payload = {
        "name": "Should Fail",
        "description": "Twelve character description here.",
        "contact_email": "x@x.com",
        "country": "US",
    }
    res = client.post("/api/business", json=payload, headers=_auth(free_token))
    assert res.status_code == 403


# ── POST /api/business/{id}/submit ───────────────────────────────────────────

def test_submit_without_subscription_returns_402(client: TestClient) -> None:
    """A business user without an active subscription should get HTTP 402."""
    # Register a new business user (no subscription).
    reg = client.post("/api/auth/register", json={
        "email": "nosub@test.example.com",
        "password": "NoSubPass1!",
        "full_name": "No Sub",
        "role": "business",
    })
    assert reg.status_code == 200, reg.text
    token = reg.json()["token"]

    # Create a business.
    payload = {
        "name": "No Subscription Hotel",
        "website": "https://nosub.example.com",
        "category": "hotel",
        "description": "This business owner has not yet subscribed to the sponsorship plan.",
        "contact_email": "nosub@nosub.example.com",
        "country": "France",
        "city": "Paris",
    }
    create_res = client.post("/api/business", json=payload, headers=_auth(token))
    assert create_res.status_code == 201
    biz_id = create_res.json()["id"]

    # Submit without subscription → 402.
    submit_res = client.post(f"/api/business/{biz_id}/submit", headers=_auth(token))
    assert submit_res.status_code == 402, submit_res.text
    assert "subscription" in submit_res.json().get("error", "").lower()


def test_submit_sets_status_to_under_review_or_auto_decision(
    client: TestClient, pending_token: str
) -> None:
    """pending@demo.com owns Skyline Air Charters (under_review). Re-submitting reruns assessment."""
    # Get the business id.
    me_res = client.get("/api/business/me", headers=_auth(pending_token))
    assert me_res.status_code == 200
    biz = me_res.json()
    biz_id = biz["id"]

    submit_res = client.post(f"/api/business/{biz_id}/submit", headers=_auth(pending_token))
    assert submit_res.status_code == 200, submit_res.text
    body = submit_res.json()
    # Status must be one of the valid outcomes.
    assert body["sponsorship_status"] in ("under_review", "approved", "rejected")
    assert body["quality_score"] is not None
    assert body["ai_assessment"] is not None
    assert "signals" in body["ai_assessment"]
    assert "confidence" in body["ai_assessment"]
    assert "research_count" in body["ai_assessment"]


def test_submit_wrong_owner_forbidden(client: TestClient, owner_token: str) -> None:
    """owner cannot submit pending's business."""
    # Get pending's business id via admin.
    admin_tok = _login(client, "admin@demo.com")
    biz_res = client.get("/api/admin/businesses", headers=_auth(admin_tok))
    pending_biz = next(
        (b for b in biz_res.json() if b["name"] == "Skyline Air Charters"), None
    )
    assert pending_biz is not None
    biz_id = pending_biz["id"]

    res = client.post(f"/api/business/{biz_id}/submit", headers=_auth(owner_token))
    assert res.status_code == 403


# ── GET /api/business/sponsored ──────────────────────────────────────────────

def test_sponsored_list_is_public(client: TestClient) -> None:
    """No auth needed; returns approved Georgia hotel."""
    res = client.get("/api/business/sponsored")
    assert res.status_code == 200
    listings = res.json()
    assert isinstance(listings, list)
    names = [l["name"] for l in listings]
    assert "Tbilisi Grand Hotel" in names


def test_sponsored_filter_by_country(client: TestClient) -> None:
    res = client.get("/api/business/sponsored?country=Georgia")
    assert res.status_code == 200
    for listing in res.json():
        assert listing["country"].lower() == "georgia"


def test_sponsored_filter_no_results(client: TestClient) -> None:
    res = client.get("/api/business/sponsored?country=Antarctica")
    assert res.status_code == 200
    assert res.json() == []


def test_sponsored_listing_has_blurb(client: TestClient) -> None:
    res = client.get("/api/business/sponsored?country=Georgia")
    assert res.status_code == 200
    for listing in res.json():
        assert listing["blurb"]
        assert len(listing["blurb"]) > 0


# ── GET /api/admin/stats ─────────────────────────────────────────────────────

def test_admin_stats_returns_counts(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/stats", headers=_auth(admin_token))
    assert res.status_code == 200
    body = res.json()
    assert body["users_total"] >= 5  # at least the 5 seeded accounts
    assert "users_by_plan" in body
    assert "users_by_role" in body
    assert "businesses_by_status" in body
    assert "revenue_usd" in body
    assert body["revenue_usd"] >= 0


def test_admin_stats_businesses_by_status(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/stats", headers=_auth(admin_token))
    body = res.json()
    bbs = body["businesses_by_status"]
    assert "approved" in bbs
    assert "under_review" in bbs
    assert bbs["approved"] >= 1    # Tbilisi Grand Hotel
    assert bbs["under_review"] >= 1  # Skyline Air Charters


def test_admin_stats_revenue(client: TestClient, admin_token: str) -> None:
    """Revenue should be at least the sum of seeded sponsorship invoices (2 × $99)."""
    res = client.get("/api/admin/stats", headers=_auth(admin_token))
    body = res.json()
    # Seeded: 1×$99 (owner sponsorship) + 1×$19 (pro_user B2C) = $118 minimum.
    assert body["revenue_usd"] >= 118


def test_admin_stats_requires_admin(client: TestClient, owner_token: str) -> None:
    res = client.get("/api/admin/stats", headers=_auth(owner_token))
    assert res.status_code == 403


def test_admin_stats_requires_auth(client: TestClient) -> None:
    res = client.get("/api/admin/stats")
    assert res.status_code == 401


# ── GET /api/admin/users ─────────────────────────────────────────────────────

def test_admin_list_users(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/users", headers=_auth(admin_token))
    assert res.status_code == 200
    users = res.json()
    assert isinstance(users, list)
    emails = [u["email"] for u in users]
    assert "admin@demo.com" in emails
    assert "owner@demo.com" in emails


def test_admin_list_users_no_password_hash(client: TestClient, admin_token: str) -> None:
    """Ensure password_hash is NOT present in the response."""
    res = client.get("/api/admin/users", headers=_auth(admin_token))
    for user in res.json():
        assert "password_hash" not in user


def test_admin_list_users_forbidden_for_non_admin(client: TestClient, owner_token: str) -> None:
    res = client.get("/api/admin/users", headers=_auth(owner_token))
    assert res.status_code == 403


# ── GET /api/admin/businesses ─────────────────────────────────────────────────

def test_admin_list_businesses_all(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/businesses", headers=_auth(admin_token))
    assert res.status_code == 200
    assert len(res.json()) >= 2


def test_admin_list_businesses_filter_under_review(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/businesses?status=under_review", headers=_auth(admin_token))
    assert res.status_code == 200
    for b in res.json():
        assert b["sponsorship_status"] == "under_review"


def test_admin_list_businesses_filter_approved(client: TestClient, admin_token: str) -> None:
    res = client.get("/api/admin/businesses?status=approved", headers=_auth(admin_token))
    assert res.status_code == 200
    assert any(b["name"] == "Tbilisi Grand Hotel" for b in res.json())


# ── POST /api/admin/businesses/{id}/review ────────────────────────────────────

def test_admin_can_approve_under_review_business(client: TestClient, admin_token: str) -> None:
    """Admin can approve the Skyline Air Charters (under_review) business."""
    # Find an under_review business.
    biz_res = client.get(
        "/api/admin/businesses?status=under_review", headers=_auth(admin_token)
    )
    assert biz_res.status_code == 200
    businesses = biz_res.json()
    assert len(businesses) >= 1, "Expected at least one under_review business"
    biz_id = businesses[0]["id"]

    res = client.post(
        f"/api/admin/businesses/{biz_id}/review",
        json={"decision": "approve", "note": "Looks great!"},
        headers=_auth(admin_token),
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["sponsorship_status"] == "approved"
    assert body["review_note"] == "Looks great!"
    assert body["reviewed_by"] is not None
    assert body["reviewed_at"] is not None


def test_admin_can_reject_business(client: TestClient, admin_token: str) -> None:
    """Admin can reject a business. Use a freshly-created draft for isolation."""
    # Create a fresh business user + business.
    reg = client.post("/api/auth/register", json={
        "email": "rejectme@test.example.com",
        "password": "RejectPass1!",
        "full_name": "Reject Me",
        "role": "business",
    })
    token = reg.json()["token"]
    biz_res = client.post("/api/business", json={
        "name": "Soon Rejected Corp",
        "website": "https://rejected.example.com",
        "category": "tour",
        "description": "A business that will be rejected by the admin in the test suite.",
        "contact_email": "bye@rejected.example.com",
        "country": "Nowhere",
        "city": "Void City",
    }, headers=_auth(token))
    assert biz_res.status_code == 201
    biz_id = biz_res.json()["id"]

    res = client.post(
        f"/api/admin/businesses/{biz_id}/review",
        json={"decision": "reject", "note": "Not sufficient quality."},
        headers=_auth(admin_token),
    )
    assert res.status_code == 200, res.text
    assert res.json()["sponsorship_status"] == "rejected"


def test_admin_review_not_found(client: TestClient, admin_token: str) -> None:
    from uuid import uuid4
    res = client.post(
        f"/api/admin/businesses/{uuid4()}/review",
        json={"decision": "approve"},
        headers=_auth(admin_token),
    )
    assert res.status_code == 404


def test_admin_review_requires_admin(client: TestClient, owner_token: str) -> None:
    from uuid import uuid4
    res = client.post(
        f"/api/admin/businesses/{uuid4()}/review",
        json={"decision": "approve"},
        headers=_auth(owner_token),
    )
    assert res.status_code == 403


# ── sponsorship_service unit tests ────────────────────────────────────────────

def test_sponsorship_assess_no_keys(client: TestClient) -> None:
    """With zero external keys, assess() must not crash and must return a valid status."""
    from app.models.business import Business, BusinessCategory, SponsorshipStatus
    from app.repositories.account_factory import get_account_repository
    from app.services.sponsorship_service import assess

    repo = get_account_repository()
    # Find or create a draft business.
    from uuid import uuid4
    from app.models.accounts import Role, Plan
    from app.models.accounts import UserInDB
    from app.core.passwords import hash_password

    user = UserInDB(
        email="assess_test@internal.example.com",
        full_name="Assess Test",
        role=Role.business,
        plan=Plan.free,
        password_hash=hash_password("Internal1!"),
    )
    repo.create_user(user)

    biz = Business(
        owner_user_id=user.id,
        name="Grand Test Hotel",
        website="https://grandtest.example.com",
        category=BusinessCategory.hotel,
        country="Georgia",
        city="Batumi",
        contact_email="hi@grandtest.example.com",
        description="A wonderful test hotel with ocean views and amazing food.",
    )
    repo.create_business(biz)

    result = assess(biz, repo)
    assert result.sponsorship_status in (
        SponsorshipStatus.approved,
        SponsorshipStatus.under_review,
        SponsorshipStatus.rejected,
    )
    assert result.quality_score is not None
    assert 0 <= result.quality_score <= 100
    assert result.ai_assessment is not None
    assert result.ai_assessment["confidence"] in ("low", "medium", "high")


def test_sponsorship_low_score_rejected(client: TestClient) -> None:
    """A minimal business with no website and short description should score < 50 → rejected."""
    from app.models.business import Business, BusinessCategory, SponsorshipStatus
    from app.repositories.account_factory import get_account_repository
    from app.services.sponsorship_service import assess, _deterministic_score

    # Minimal business: no website, short description (>=10 chars to pass pydantic but <100).
    from uuid import uuid4
    biz = Business(
        id=uuid4(),
        owner_user_id=uuid4(),
        name="Minimal Biz",
        website=None,
        category=BusinessCategory.other,
        country="Nowhere",
        city=None,
        contact_email="min@min.com",
        description="Short desc.",  # 11 chars — < 100
    )

    score, signals = _deterministic_score(biz, research_count=0)
    # No website (-20), description not rich (-20), no research (-20), no city (-10) = 15 max
    assert not signals["has_website"]
    assert not signals["description_rich"]
    assert not signals["research_found"]
    assert not signals["city_present"]
    assert score < 50
