"""In-memory AccountRepository + demo seed (SAAS_SPEC §2-§4).

Zero-dependency fallback so auth/plans/billing/B2B all work with no Supabase. Thread-safe
enough for the single-process MVP. The Supabase implementation mirrors this contract.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from threading import RLock
from uuid import UUID, uuid4

from app.core.config import settings
from app.core.logging import get_logger
from app.core.passwords import hash_password
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import (
    Invoice,
    Plan,
    Role,
    Subscription,
    SubscriptionStatus,
    UserInDB,
)
from app.models.business import Business, BusinessCategory, SponsorshipStatus

logger = get_logger("app.repo.account.memory")


class InMemoryAccountRepository(AccountRepository):
    def __init__(self) -> None:
        self._lock = RLock()
        self._users: dict[UUID, UserInDB] = {}
        self._email_index: dict[str, UUID] = {}
        self._subscriptions: dict[UUID, Subscription] = {}
        self._invoices: dict[UUID, Invoice] = {}
        self._usage: dict[tuple[UUID, str], int] = {}
        self._businesses: dict[UUID, Business] = {}

    # ---- Users ----
    def create_user(self, user: UserInDB) -> UserInDB:
        with self._lock:
            self._users[user.id] = user
            self._email_index[user.email.lower()] = user.id
        return user

    def get_user_by_id(self, user_id: UUID) -> UserInDB | None:
        return self._users.get(user_id)

    def get_user_by_email(self, email: str) -> UserInDB | None:
        uid = self._email_index.get(email.lower())
        return self._users.get(uid) if uid else None

    def update_user(self, user: UserInDB) -> UserInDB:
        with self._lock:
            self._users[user.id] = user
        return user

    def list_users(self) -> list[UserInDB]:
        return list(self._users.values())

    # ---- Subscriptions ----
    def create_subscription(self, subscription: Subscription) -> Subscription:
        with self._lock:
            self._subscriptions[subscription.id] = subscription
        return subscription

    def get_active_subscription(self, user_id: UUID) -> Subscription | None:
        active = [
            s for s in self._subscriptions.values()
            if s.user_id == user_id and s.status == SubscriptionStatus.active
        ]
        active.sort(key=lambda s: s.created_at, reverse=True)
        return active[0] if active else None

    def update_subscription(self, subscription: Subscription) -> Subscription:
        with self._lock:
            self._subscriptions[subscription.id] = subscription
        return subscription

    def list_subscriptions(self, user_id: UUID) -> list[Subscription]:
        return [s for s in self._subscriptions.values() if s.user_id == user_id]

    def list_all_subscriptions(self) -> list[Subscription]:
        return list(self._subscriptions.values())

    # ---- Invoices ----
    def create_invoice(self, invoice: Invoice) -> Invoice:
        with self._lock:
            self._invoices[invoice.id] = invoice
        return invoice

    def list_invoices(self, user_id: UUID) -> list[Invoice]:
        rows = [i for i in self._invoices.values() if i.user_id == user_id]
        rows.sort(key=lambda i: i.created_at, reverse=True)
        return rows

    def list_all_invoices(self) -> list[Invoice]:
        return list(self._invoices.values())

    # ---- Usage ----
    def increment_usage(self, user_id: UUID, day: str) -> int:
        with self._lock:
            key = (user_id, day)
            self._usage[key] = self._usage.get(key, 0) + 1
            return self._usage[key]

    def get_usage(self, user_id: UUID, day: str) -> int:
        return self._usage.get((user_id, day), 0)

    # ---- Businesses ----
    def create_business(self, business: Business) -> Business:
        with self._lock:
            self._businesses[business.id] = business
        return business

    def get_business(self, business_id: UUID) -> Business | None:
        return self._businesses.get(business_id)

    def get_business_by_owner(self, owner_user_id: UUID) -> Business | None:
        for b in self._businesses.values():
            if b.owner_user_id == owner_user_id:
                return b
        return None

    def update_business(self, business: Business) -> Business:
        with self._lock:
            self._businesses[business.id] = business
        return business

    def list_businesses(self, status: SponsorshipStatus | None = None) -> list[Business]:
        rows = list(self._businesses.values())
        if status is not None:
            rows = [b for b in rows if b.sponsorship_status == status]
        rows.sort(key=lambda b: b.created_at, reverse=True)
        return rows

    def list_approved_sponsored(
        self, country: str | None = None, category: str | None = None
    ) -> list[Business]:
        rows = [b for b in self._businesses.values() if b.sponsorship_status == SponsorshipStatus.approved]
        if country:
            rows = [b for b in rows if b.country.lower() == country.lower()]
        if category:
            rows = [b for b in rows if b.category.value == category]
        return rows


def seed_demo_accounts(repo: AccountRepository) -> None:
    """Create demo users/subscriptions/businesses if absent (SAAS_SPEC §2). Idempotent."""
    if not settings.seed_demo_accounts:
        return
    if repo.get_user_by_email("admin@demo.com"):
        return  # already seeded

    pw = hash_password(settings.demo_password)
    now = datetime.now(UTC)
    period_end = now + timedelta(days=30)

    def mk(email: str, name: str, role: Role, plan: Plan) -> UserInDB:
        user = UserInDB(email=email, full_name=name, role=role, plan=plan, password_hash=pw)
        return repo.create_user(user)

    free_user = mk("free@demo.com", "Demo Free User", Role.user, Plan.free)
    pro_user = mk("pro@demo.com", "Demo Pro User", Role.user, Plan.pro)
    owner = mk("owner@demo.com", "Demo Business Owner", Role.business, Plan.free)
    pending = mk("pending@demo.com", "Pending Business Owner", Role.business, Plan.free)
    mk("admin@demo.com", "Demo Admin", Role.admin, Plan.pro)

    # Pro subscription + invoice for the pro user (billing looks real).
    pro_sub = repo.create_subscription(Subscription(
        user_id=pro_user.id, plan=Plan.pro, price_usd=settings.plan_prices_usd["pro"],
        current_period_end=period_end,
    ))
    repo.create_invoice(Invoice(
        user_id=pro_user.id, subscription_id=pro_sub.id, amount_usd=pro_sub.price_usd,
        plan=Plan.pro, period_end=period_end,
    ))

    # Owner has an active sponsorship subscription (businesses have no free tier).
    owner_sub = repo.create_subscription(Subscription(
        user_id=owner.id, plan=Plan.pro, price_usd=settings.sponsorship_fee_usd,
        provider_ref="sim_sponsorship", current_period_end=period_end,
    ))
    repo.create_invoice(Invoice(
        user_id=owner.id, subscription_id=owner_sub.id, amount_usd=settings.sponsorship_fee_usd,
        plan=Plan.pro, period_end=period_end,
    ))
    repo.create_subscription(Subscription(
        user_id=pending.id, plan=Plan.pro, price_usd=settings.sponsorship_fee_usd,
        provider_ref="sim_sponsorship", current_period_end=period_end,
    ))

    # Approved business -> shows as a sponsored listing for Georgia results.
    repo.create_business(Business(
        owner_user_id=owner.id, name="Tbilisi Grand Hotel", website="https://tbilisigrand.example.com",
        category=BusinessCategory.hotel, country="Georgia", city="Tbilisi",
        contact_email="stay@tbilisigrand.example.com",
        description="Five-star boutique hotel in central Tbilisi with mountain views and award-winning hospitality.",
        sponsorship_status=SponsorshipStatus.approved, quality_score=88,
        ai_assessment={"summary": "Strong reputation and complete profile.", "confidence": "high"},
    ))
    # Under-review business -> appears in the admin queue for a live approve/reject demo.
    repo.create_business(Business(
        owner_user_id=pending.id, name="Skyline Air Charters", website="https://skylineair.example.com",
        category=BusinessCategory.flight, country="Turkey", city="Istanbul",
        contact_email="ops@skylineair.example.com",
        description="Regional charter flights across Turkey and the Caucasus with flexible scheduling.",
        sponsorship_status=SponsorshipStatus.under_review, quality_score=64,
        ai_assessment={"summary": "Moderate signals; needs human review.", "confidence": "medium"},
    ))
    logger.info("Seeded demo accounts (free/pro/owner/pending/admin) + 2 businesses")
