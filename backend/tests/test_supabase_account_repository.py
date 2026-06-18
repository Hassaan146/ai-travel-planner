"""Offline tests for SupabaseAccountRepository.

All tests use a tiny in-memory fake Supabase client injected via the optional
``client=`` parameter on ``SupabaseAccountRepository.__init__``.  No real
network calls are made.

Coverage goals:
1. ``SupabaseAccountRepository`` satisfies the full ``AccountRepository``
   interface (no abstract methods remain — construction must succeed).
2. User create + get_by_email round-trip (including password_hash fidelity).
3. Subscription create + get_active returns the active subscription.
4. Subscription update changes status.
5. Invoice create + list_invoices round-trip.
6. increment_usage returns increasing counts; get_usage reads back correctly.
7. Business create + list_businesses(status) filter.
8. list_approved_sponsored with country / category filters.
9. Graceful degradation: getters return None / [] on empty store.
"""

from __future__ import annotations

import inspect
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

import pytest

from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Invoice, Plan, Role, Subscription, SubscriptionStatus, UserInDB
from app.models.business import Business, BusinessCategory, SponsorshipStatus
from app.repositories.supabase_account_repository import SupabaseAccountRepository


# ---------------------------------------------------------------------------
# Fake Supabase client (mirrors test_supabase_repository.py pattern)
# ---------------------------------------------------------------------------

class _FakeResult:
    def __init__(self, data: list[dict[str, Any]]) -> None:
        self.data = data


class _FakeQuery:
    def __init__(self, rows: list[dict[str, Any]], *, insert_target: list[dict[str, Any]] | None = None) -> None:
        self._rows = list(rows)
        self._insert_target = insert_target
        self._filters: list[tuple[str, Any]] = []
        self._selected_cols: list[str] | None = None
        self._upsert_row: dict[str, Any] | None = None
        self._upsert_on_conflict: str | None = None
        self._insert_row: dict[str, Any] | None = None

    def select(self, cols: str = "*") -> "_FakeQuery":
        if cols != "*":
            self._selected_cols = [c.strip() for c in cols.split(",")]
        return self

    def eq(self, col: str, value: Any) -> "_FakeQuery":
        self._filters.append((col, str(value)))
        return self

    def upsert(self, row: dict[str, Any], on_conflict: str = "id") -> "_FakeQuery":
        self._upsert_row = row
        self._upsert_on_conflict = on_conflict
        return self

    def insert(self, row: dict[str, Any]) -> "_FakeQuery":
        self._insert_row = row
        return self

    def execute(self) -> _FakeResult:
        if self._upsert_row is not None and self._insert_target is not None:
            # Support composite conflict keys like "user_id,day"
            conflict_key_raw = self._upsert_on_conflict or "id"
            conflict_keys = [k.strip() for k in conflict_key_raw.split(",")]

            def _conflict_match(existing: dict) -> bool:
                return all(
                    str(existing.get(k)) == str(self._upsert_row.get(k))
                    for k in conflict_keys
                )

            self._insert_target[:] = [r for r in self._insert_target if not _conflict_match(r)]
            self._insert_target.append(self._upsert_row)
            return _FakeResult([self._upsert_row])

        if self._insert_row is not None and self._insert_target is not None:
            self._insert_target.append(self._insert_row)
            return _FakeResult([self._insert_row])

        # SELECT path
        results = list(self._rows)
        for col, val in self._filters:
            results = [r for r in results if str(r.get(col, "")) == val]

        if self._selected_cols:
            results = [{k: r[k] for k in self._selected_cols if k in r} for r in results]

        return _FakeResult(results)


class _FakeTableProxy:
    def __init__(self, store: list[dict[str, Any]]) -> None:
        self._store = store

    def select(self, cols: str = "*") -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).select(cols)

    def eq(self, col: str, value: Any) -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).eq(col, value)

    def upsert(self, row: dict[str, Any], on_conflict: str = "id") -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).upsert(row, on_conflict)

    def insert(self, row: dict[str, Any]) -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).insert(row)


class FakeSupabaseClient:
    """Minimal in-memory fake that mirrors the Supabase client's ``table()`` API."""

    def __init__(self) -> None:
        self._data: dict[str, list[dict[str, Any]]] = defaultdict(list)

    def table(self, name: str) -> _FakeTableProxy:
        return _FakeTableProxy(self._data[name])

    def rows(self, table: str) -> list[dict[str, Any]]:
        return self._data[table]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_user(email: str = "alice@example.com") -> UserInDB:
    return UserInDB(
        email=email,
        full_name="Alice Example",
        role=Role.user,
        plan=Plan.free,
        password_hash="hashed_pw_abc",
    )


def _make_subscription(user_id, *, status: SubscriptionStatus = SubscriptionStatus.active) -> Subscription:
    return Subscription(
        user_id=user_id,
        plan=Plan.pro,
        status=status,
        price_usd=999,
        current_period_end=datetime.now(UTC) + timedelta(days=30),
    )


def _make_invoice(user_id, subscription_id=None) -> Invoice:
    return Invoice(
        user_id=user_id,
        subscription_id=subscription_id,
        amount_usd=999,
        plan=Plan.pro,
        period_end=datetime.now(UTC) + timedelta(days=30),
    )


def _make_business(owner_id, *, status: SponsorshipStatus = SponsorshipStatus.approved) -> Business:
    return Business(
        owner_user_id=owner_id,
        name="Grand Hotel Tbilisi",
        website="https://example.com",
        category=BusinessCategory.hotel,
        description="A lovely hotel in the heart of Tbilisi.",
        contact_email="stay@example.com",
        country="Georgia",
        city="Tbilisi",
        sponsorship_status=status,
        quality_score=88,
        ai_assessment={"summary": "Great profile", "confidence": "high"},
    )


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def fake_client() -> FakeSupabaseClient:
    return FakeSupabaseClient()


@pytest.fixture()
def repo(fake_client: FakeSupabaseClient) -> SupabaseAccountRepository:
    return SupabaseAccountRepository(client=fake_client)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

class TestInterface:
    """SupabaseAccountRepository must fully implement AccountRepository."""

    def test_is_concrete_subclass(self, repo: SupabaseAccountRepository) -> None:
        abstract_methods = {
            name
            for name, value in inspect.getmembers(AccountRepository)
            if getattr(value, "__isabstractmethod__", False)
        }
        implemented = {
            name
            for name in abstract_methods
            if not getattr(getattr(SupabaseAccountRepository, name, None), "__isabstractmethod__", False)
        }
        assert implemented == abstract_methods, (
            f"SupabaseAccountRepository is missing: {abstract_methods - implemented}"
        )

    def test_construction_with_fake_client(self, repo: SupabaseAccountRepository) -> None:
        assert isinstance(repo, AccountRepository)


class TestUsers:
    def test_create_and_get_by_email(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user("bob@example.com")
        created = repo.create_user(user)
        assert created.id == user.id

        fetched = repo.get_user_by_email("bob@example.com")
        assert fetched is not None
        assert fetched.id == user.id
        assert fetched.email == "bob@example.com"
        assert fetched.password_hash == "hashed_pw_abc"
        assert fetched.role == Role.user
        assert fetched.plan == Plan.free

    def test_get_by_email_case_insensitive(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user("Carol@Example.COM")
        repo.create_user(user)
        fetched = repo.get_user_by_email("carol@example.com")
        assert fetched is not None
        assert fetched.id == user.id

    def test_get_user_by_id(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user("dave@example.com")
        repo.create_user(user)
        fetched = repo.get_user_by_id(user.id)
        assert fetched is not None
        assert fetched.email == "dave@example.com"

    def test_get_nonexistent_user_returns_none(self, repo: SupabaseAccountRepository) -> None:
        assert repo.get_user_by_id(uuid4()) is None
        assert repo.get_user_by_email("nobody@example.com") is None

    def test_update_user(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user("eve@example.com")
        repo.create_user(user)
        upgraded = user.model_copy(update={"plan": Plan.pro})
        repo.update_user(upgraded)
        fetched = repo.get_user_by_id(user.id)
        assert fetched is not None
        assert fetched.plan == Plan.pro

    def test_list_users(self, repo: SupabaseAccountRepository) -> None:
        u1 = _make_user("u1@example.com")
        u2 = _make_user("u2@example.com")
        repo.create_user(u1)
        repo.create_user(u2)
        users = repo.list_users()
        assert len(users) == 2


class TestSubscriptions:
    def test_create_and_get_active(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user()
        repo.create_user(user)
        sub = _make_subscription(user.id)
        repo.create_subscription(sub)

        active = repo.get_active_subscription(user.id)
        assert active is not None
        assert active.id == sub.id
        assert active.status == SubscriptionStatus.active
        assert active.plan == Plan.pro

    def test_get_active_returns_none_when_canceled(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user()
        repo.create_user(user)
        sub = _make_subscription(user.id, status=SubscriptionStatus.canceled)
        repo.create_subscription(sub)
        assert repo.get_active_subscription(user.id) is None

    def test_update_subscription_changes_status(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user()
        repo.create_user(user)
        sub = _make_subscription(user.id)
        repo.create_subscription(sub)

        canceled = sub.model_copy(update={"status": SubscriptionStatus.canceled})
        repo.update_subscription(canceled)

        assert repo.get_active_subscription(user.id) is None
        all_subs = repo.list_subscriptions(user.id)
        assert len(all_subs) == 1
        assert all_subs[0].status == SubscriptionStatus.canceled

    def test_list_subscriptions_by_user(self, repo: SupabaseAccountRepository) -> None:
        u1 = _make_user("u1@example.com")
        u2 = _make_user("u2@example.com")
        repo.create_user(u1)
        repo.create_user(u2)
        s1 = _make_subscription(u1.id)
        s2 = _make_subscription(u2.id)
        repo.create_subscription(s1)
        repo.create_subscription(s2)

        u1_subs = repo.list_subscriptions(u1.id)
        assert len(u1_subs) == 1
        assert u1_subs[0].id == s1.id

    def test_list_all_subscriptions(self, repo: SupabaseAccountRepository) -> None:
        u1 = _make_user("x1@example.com")
        u2 = _make_user("x2@example.com")
        repo.create_user(u1)
        repo.create_user(u2)
        repo.create_subscription(_make_subscription(u1.id))
        repo.create_subscription(_make_subscription(u2.id))
        assert len(repo.list_all_subscriptions()) == 2


class TestInvoices:
    def test_create_and_list_invoices(self, repo: SupabaseAccountRepository) -> None:
        user = _make_user()
        repo.create_user(user)
        sub = _make_subscription(user.id)
        repo.create_subscription(sub)
        inv = _make_invoice(user.id, sub.id)
        repo.create_invoice(inv)

        invoices = repo.list_invoices(user.id)
        assert len(invoices) == 1
        assert invoices[0].id == inv.id
        assert invoices[0].amount_usd == 999
        assert invoices[0].plan == Plan.pro

    def test_list_invoices_returns_empty_for_unknown_user(self, repo: SupabaseAccountRepository) -> None:
        assert repo.list_invoices(uuid4()) == []

    def test_list_all_invoices(self, repo: SupabaseAccountRepository) -> None:
        u1 = _make_user("inv1@example.com")
        u2 = _make_user("inv2@example.com")
        repo.create_user(u1)
        repo.create_user(u2)
        repo.create_invoice(_make_invoice(u1.id))
        repo.create_invoice(_make_invoice(u2.id))
        assert len(repo.list_all_invoices()) == 2


class TestUsage:
    def test_increment_returns_increasing_counts(self, repo: SupabaseAccountRepository) -> None:
        uid = uuid4()
        day = "2026-06-17"
        c1 = repo.increment_usage(uid, day)
        c2 = repo.increment_usage(uid, day)
        c3 = repo.increment_usage(uid, day)
        assert c1 == 1
        assert c2 == 2
        assert c3 == 3

    def test_get_usage_returns_current_count(self, repo: SupabaseAccountRepository) -> None:
        uid = uuid4()
        day = "2026-06-17"
        repo.increment_usage(uid, day)
        repo.increment_usage(uid, day)
        assert repo.get_usage(uid, day) == 2

    def test_get_usage_zero_for_unknown(self, repo: SupabaseAccountRepository) -> None:
        assert repo.get_usage(uuid4(), "2026-01-01") == 0

    def test_usage_isolated_by_day(self, repo: SupabaseAccountRepository) -> None:
        uid = uuid4()
        repo.increment_usage(uid, "2026-06-16")
        repo.increment_usage(uid, "2026-06-16")
        repo.increment_usage(uid, "2026-06-17")
        assert repo.get_usage(uid, "2026-06-16") == 2
        assert repo.get_usage(uid, "2026-06-17") == 1

    def test_usage_isolated_by_user(self, repo: SupabaseAccountRepository) -> None:
        uid1, uid2 = uuid4(), uuid4()
        repo.increment_usage(uid1, "2026-06-17")
        repo.increment_usage(uid1, "2026-06-17")
        repo.increment_usage(uid2, "2026-06-17")
        assert repo.get_usage(uid1, "2026-06-17") == 2
        assert repo.get_usage(uid2, "2026-06-17") == 1


class TestBusinesses:
    def test_create_and_get_business(self, repo: SupabaseAccountRepository) -> None:
        owner_id = uuid4()
        biz = _make_business(owner_id)
        repo.create_business(biz)

        fetched = repo.get_business(biz.id)
        assert fetched is not None
        assert fetched.id == biz.id
        assert fetched.name == "Grand Hotel Tbilisi"
        assert fetched.sponsorship_status == SponsorshipStatus.approved
        assert fetched.ai_assessment == {"summary": "Great profile", "confidence": "high"}

    def test_get_business_by_owner(self, repo: SupabaseAccountRepository) -> None:
        owner_id = uuid4()
        biz = _make_business(owner_id)
        repo.create_business(biz)

        fetched = repo.get_business_by_owner(owner_id)
        assert fetched is not None
        assert fetched.id == biz.id

    def test_get_nonexistent_business_returns_none(self, repo: SupabaseAccountRepository) -> None:
        assert repo.get_business(uuid4()) is None
        assert repo.get_business_by_owner(uuid4()) is None

    def test_update_business(self, repo: SupabaseAccountRepository) -> None:
        owner_id = uuid4()
        biz = _make_business(owner_id, status=SponsorshipStatus.under_review)
        repo.create_business(biz)

        approved = biz.model_copy(update={"sponsorship_status": SponsorshipStatus.approved})
        repo.update_business(approved)

        fetched = repo.get_business(biz.id)
        assert fetched is not None
        assert fetched.sponsorship_status == SponsorshipStatus.approved

    def test_list_businesses_no_filter(self, repo: SupabaseAccountRepository) -> None:
        b1 = _make_business(uuid4(), status=SponsorshipStatus.approved)
        b2 = _make_business(uuid4(), status=SponsorshipStatus.under_review)
        repo.create_business(b1)
        repo.create_business(b2)
        result = repo.list_businesses()
        assert len(result) == 2

    def test_list_businesses_filtered_by_status(self, repo: SupabaseAccountRepository) -> None:
        b1 = _make_business(uuid4(), status=SponsorshipStatus.approved)
        b2 = _make_business(uuid4(), status=SponsorshipStatus.under_review)
        b3 = _make_business(uuid4(), status=SponsorshipStatus.under_review)
        repo.create_business(b1)
        repo.create_business(b2)
        repo.create_business(b3)

        approved = repo.list_businesses(SponsorshipStatus.approved)
        under_review = repo.list_businesses(SponsorshipStatus.under_review)

        assert len(approved) == 1
        assert approved[0].id == b1.id
        assert len(under_review) == 2

    def test_list_approved_sponsored_no_filter(self, repo: SupabaseAccountRepository) -> None:
        b1 = _make_business(uuid4(), status=SponsorshipStatus.approved)
        b2 = _make_business(uuid4(), status=SponsorshipStatus.under_review)
        repo.create_business(b1)
        repo.create_business(b2)

        result = repo.list_approved_sponsored()
        assert len(result) == 1
        assert result[0].id == b1.id

    def test_list_approved_sponsored_country_filter(self, repo: SupabaseAccountRepository) -> None:
        geo_biz = _make_business(uuid4(), status=SponsorshipStatus.approved)
        tur_biz = Business(
            owner_user_id=uuid4(),
            name="Istanbul Tours",
            website="https://istanbul.example.com",
            category=BusinessCategory.tour,
            description="Amazing tours around Istanbul and Turkey.",
            contact_email="tours@istanbul.example.com",
            country="Turkey",
            city="Istanbul",
            sponsorship_status=SponsorshipStatus.approved,
        )
        repo.create_business(geo_biz)
        repo.create_business(tur_biz)

        result = repo.list_approved_sponsored(country="Georgia")
        assert len(result) == 1
        assert result[0].country == "Georgia"

    def test_list_approved_sponsored_category_filter(self, repo: SupabaseAccountRepository) -> None:
        hotel_biz = _make_business(uuid4(), status=SponsorshipStatus.approved)
        flight_biz = Business(
            owner_user_id=uuid4(),
            name="Sky Charters",
            website="https://sky.example.com",
            category=BusinessCategory.flight,
            description="Charter flights across the Caucasus region.",
            contact_email="fly@sky.example.com",
            country="Georgia",
            city="Tbilisi",
            sponsorship_status=SponsorshipStatus.approved,
        )
        repo.create_business(hotel_biz)
        repo.create_business(flight_biz)

        hotels = repo.list_approved_sponsored(category="hotel")
        flights = repo.list_approved_sponsored(category="flight")

        assert len(hotels) == 1
        assert hotels[0].category == BusinessCategory.hotel
        assert len(flights) == 1
        assert flights[0].category == BusinessCategory.flight

    def test_list_businesses_empty_returns_empty_list(self, repo: SupabaseAccountRepository) -> None:
        assert repo.list_businesses() == []
        assert repo.list_approved_sponsored() == []
