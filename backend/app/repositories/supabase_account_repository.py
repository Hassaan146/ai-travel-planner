"""Supabase persistence adapter for the SaaS domain (GoF: Repository/Adapter).

Implements ``AccountRepository`` backed by a Supabase (PostgreSQL) project.
All calls use the *service-role* key so they bypass Row-Level Security —
this adapter is server-side only and must never be exposed to client code.

## Graceful degradation
Every method wraps Supabase calls in try/except and logs via
``app.core.logging.get_logger``.  On failure:
- Getters return ``None`` or ``[]``.
- Writers log the error and still return the in-memory object so the
  triggering request continues to succeed.
- ``increment_usage`` returns the locally computed optimistic value on failure.
"""

from __future__ import annotations

import json
from typing import Any
from uuid import UUID

from app.core.logging import get_logger
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Invoice, Plan, Role, Subscription, SubscriptionStatus, UserInDB
from app.models.business import Business, BusinessCategory, SponsorshipStatus

logger = get_logger("app.repo.account.supabase")


def _parse_dt(value: str | None):
    """Parse ISO datetime string, returning None if blank."""
    if not value:
        return None
    from datetime import datetime, timezone
    # Supabase returns timezone-aware ISO strings; fromisoformat handles +00:00
    try:
        dt = datetime.fromisoformat(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return None


def _row_to_user(row: dict[str, Any]) -> UserInDB:
    return UserInDB(
        id=UUID(row["id"]),
        email=row["email"],
        full_name=row["full_name"],
        role=Role(row["role"]),
        plan=Plan(row["plan"]),
        password_hash=row["password_hash"],
        created_at=_parse_dt(row.get("created_at")) or __import__("datetime").datetime.now(__import__("datetime").timezone.utc),
    )


def _row_to_subscription(row: dict[str, Any]) -> Subscription:
    return Subscription(
        id=UUID(row["id"]),
        user_id=UUID(row["user_id"]),
        plan=Plan(row["plan"]),
        status=SubscriptionStatus(row["status"]),
        price_usd=int(row["price_usd"]),
        provider=row.get("provider", "simulated"),
        provider_ref=row.get("provider_ref"),
        started_at=_parse_dt(row.get("started_at")),
        current_period_end=_parse_dt(row.get("current_period_end")),
        created_at=_parse_dt(row.get("created_at")) or __import__("datetime").datetime.now(__import__("datetime").timezone.utc),
    )


def _row_to_invoice(row: dict[str, Any]) -> Invoice:
    return Invoice(
        id=UUID(row["id"]),
        user_id=UUID(row["user_id"]),
        subscription_id=UUID(row["subscription_id"]) if row.get("subscription_id") else None,
        amount_usd=int(row["amount_usd"]),
        plan=Plan(row["plan"]),
        status=row.get("status", "paid"),
        provider=row.get("provider", "simulated"),
        period_start=_parse_dt(row.get("period_start")),
        period_end=_parse_dt(row.get("period_end")),
        created_at=_parse_dt(row.get("created_at")) or __import__("datetime").datetime.now(__import__("datetime").timezone.utc),
    )


def _row_to_business(row: dict[str, Any]) -> Business:
    ai_assessment = row.get("ai_assessment")
    if isinstance(ai_assessment, str):
        try:
            ai_assessment = json.loads(ai_assessment)
        except Exception:
            ai_assessment = None

    return Business(
        id=UUID(row["id"]),
        owner_user_id=UUID(row["owner_user_id"]),
        name=row["name"],
        website=row.get("website"),
        category=BusinessCategory(row["category"]),
        description=row.get("description", ""),
        contact_email=row["contact_email"],
        country=row["country"],
        city=row.get("city"),
        sponsorship_status=SponsorshipStatus(row["sponsorship_status"]),
        quality_score=row.get("quality_score"),
        ai_assessment=ai_assessment,
        reviewed_by=UUID(row["reviewed_by"]) if row.get("reviewed_by") else None,
        reviewed_at=_parse_dt(row.get("reviewed_at")),
        review_note=row.get("review_note"),
        created_at=_parse_dt(row.get("created_at")) or __import__("datetime").datetime.now(__import__("datetime").timezone.utc),
    )


class SupabaseAccountRepository(AccountRepository):
    """AccountRepository backed by a Supabase project (service-role client)."""

    def __init__(self, client: Any = None) -> None:
        """Initialise the Supabase client.

        Parameters
        ----------
        client:
            Optional pre-built Supabase client (used in tests to inject a fake).
            When *None* the real client is created from ``settings``.
        """
        if client is not None:
            self._client = client
            return

        from app.core.config import settings
        from supabase import create_client  # type: ignore[import]

        self._client = create_client(
            settings.supabase_url,  # type: ignore[arg-type]
            settings.supabase_service_role_key,  # type: ignore[arg-type]
        )

    def _table(self, name: str):  # noqa: ANN202
        return self._client.table(name)

    # ------------------------------------------------------------------
    # Users
    # ------------------------------------------------------------------

    def create_user(self, user: UserInDB) -> UserInDB:
        try:
            row: dict[str, Any] = {
                "id": str(user.id),
                "email": user.email.lower(),
                "full_name": user.full_name,
                "role": user.role.value,
                "plan": user.plan.value,
                "password_hash": user.password_hash,
                "created_at": user.created_at.isoformat(),
            }
            self._table("app_users").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("create_user failed for id=%s; returning in-memory object", user.id)
        return user

    def get_user_by_id(self, user_id: UUID) -> UserInDB | None:
        try:
            result = (
                self._table("app_users")
                .select("*")
                .eq("id", str(user_id))
                .execute()
            )
            if result.data:
                return _row_to_user(result.data[0])
        except Exception:
            logger.exception("get_user_by_id failed for id=%s", user_id)
        return None

    def get_user_by_email(self, email: str) -> UserInDB | None:
        try:
            result = (
                self._table("app_users")
                .select("*")
                .eq("email", email.lower())
                .execute()
            )
            if result.data:
                return _row_to_user(result.data[0])
        except Exception:
            logger.exception("get_user_by_email failed for email=%s", email)
        return None

    def update_user(self, user: UserInDB) -> UserInDB:
        try:
            row: dict[str, Any] = {
                "id": str(user.id),
                "email": user.email.lower(),
                "full_name": user.full_name,
                "role": user.role.value,
                "plan": user.plan.value,
                "password_hash": user.password_hash,
                "created_at": user.created_at.isoformat(),
            }
            self._table("app_users").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("update_user failed for id=%s; returning in-memory object", user.id)
        return user

    def list_users(self) -> list[UserInDB]:
        try:
            result = self._table("app_users").select("*").execute()
            if result.data:
                return [_row_to_user(r) for r in result.data]
        except Exception:
            logger.exception("list_users failed")
        return []

    # ------------------------------------------------------------------
    # Subscriptions
    # ------------------------------------------------------------------

    def create_subscription(self, subscription: Subscription) -> Subscription:
        try:
            row: dict[str, Any] = {
                "id": str(subscription.id),
                "user_id": str(subscription.user_id),
                "plan": subscription.plan.value,
                "status": subscription.status.value,
                "price_usd": subscription.price_usd,
                "provider": subscription.provider,
                "provider_ref": subscription.provider_ref,
                "started_at": subscription.started_at.isoformat() if subscription.started_at else None,
                "current_period_end": subscription.current_period_end.isoformat() if subscription.current_period_end else None,
                "created_at": subscription.created_at.isoformat(),
            }
            self._table("subscriptions").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("create_subscription failed for id=%s", subscription.id)
        return subscription

    def get_active_subscription(self, user_id: UUID) -> Subscription | None:
        try:
            result = (
                self._table("subscriptions")
                .select("*")
                .eq("user_id", str(user_id))
                .eq("status", SubscriptionStatus.active.value)
                .execute()
            )
            if result.data:
                # Sort by created_at descending and return the latest
                rows = sorted(result.data, key=lambda r: r.get("created_at", ""), reverse=True)
                return _row_to_subscription(rows[0])
        except Exception:
            logger.exception("get_active_subscription failed for user_id=%s", user_id)
        return None

    def update_subscription(self, subscription: Subscription) -> Subscription:
        try:
            row: dict[str, Any] = {
                "id": str(subscription.id),
                "user_id": str(subscription.user_id),
                "plan": subscription.plan.value,
                "status": subscription.status.value,
                "price_usd": subscription.price_usd,
                "provider": subscription.provider,
                "provider_ref": subscription.provider_ref,
                "started_at": subscription.started_at.isoformat() if subscription.started_at else None,
                "current_period_end": subscription.current_period_end.isoformat() if subscription.current_period_end else None,
                "created_at": subscription.created_at.isoformat(),
            }
            self._table("subscriptions").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("update_subscription failed for id=%s", subscription.id)
        return subscription

    def list_subscriptions(self, user_id: UUID) -> list[Subscription]:
        try:
            result = (
                self._table("subscriptions")
                .select("*")
                .eq("user_id", str(user_id))
                .execute()
            )
            if result.data:
                return [_row_to_subscription(r) for r in result.data]
        except Exception:
            logger.exception("list_subscriptions failed for user_id=%s", user_id)
        return []

    def list_all_subscriptions(self) -> list[Subscription]:
        try:
            result = self._table("subscriptions").select("*").execute()
            if result.data:
                return [_row_to_subscription(r) for r in result.data]
        except Exception:
            logger.exception("list_all_subscriptions failed")
        return []

    # ------------------------------------------------------------------
    # Invoices
    # ------------------------------------------------------------------

    def create_invoice(self, invoice: Invoice) -> Invoice:
        try:
            row: dict[str, Any] = {
                "id": str(invoice.id),
                "user_id": str(invoice.user_id),
                "subscription_id": str(invoice.subscription_id) if invoice.subscription_id else None,
                "amount_usd": invoice.amount_usd,
                "plan": invoice.plan.value,
                "status": invoice.status,
                "provider": invoice.provider,
                "period_start": invoice.period_start.isoformat() if invoice.period_start else None,
                "period_end": invoice.period_end.isoformat() if invoice.period_end else None,
                "created_at": invoice.created_at.isoformat(),
            }
            self._table("invoices").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("create_invoice failed for id=%s", invoice.id)
        return invoice

    def list_invoices(self, user_id: UUID) -> list[Invoice]:
        try:
            result = (
                self._table("invoices")
                .select("*")
                .eq("user_id", str(user_id))
                .execute()
            )
            if result.data:
                rows = sorted(result.data, key=lambda r: r.get("created_at", ""), reverse=True)
                return [_row_to_invoice(r) for r in rows]
        except Exception:
            logger.exception("list_invoices failed for user_id=%s", user_id)
        return []

    def list_all_invoices(self) -> list[Invoice]:
        try:
            result = self._table("invoices").select("*").execute()
            if result.data:
                return [_row_to_invoice(r) for r in result.data]
        except Exception:
            logger.exception("list_all_invoices failed")
        return []

    # ------------------------------------------------------------------
    # Usage (daily quota)
    # ------------------------------------------------------------------

    def increment_usage(self, user_id: UUID, day: str) -> int:
        """Increment and return the daily run count for user.

        Uses select-then-upsert (fine for MVP single-process usage).
        Returns the new count, or an optimistic value on failure.
        """
        uid_str = str(user_id)
        try:
            # Read existing count
            result = (
                self._table("usage_records")
                .select("count")
                .eq("user_id", uid_str)
                .eq("day", day)
                .execute()
            )
            current = 0
            if result.data:
                current = int(result.data[0].get("count", 0))
            new_count = current + 1
            row: dict[str, Any] = {
                "user_id": uid_str,
                "day": day,
                "count": new_count,
            }
            self._table("usage_records").upsert(row, on_conflict="user_id,day").execute()
            return new_count
        except Exception:
            logger.exception("increment_usage failed for user_id=%s day=%s", user_id, day)
            # Best-effort: return 1 so the caller isn't blocked
            return 1

    def get_usage(self, user_id: UUID, day: str) -> int:
        try:
            result = (
                self._table("usage_records")
                .select("count")
                .eq("user_id", str(user_id))
                .eq("day", day)
                .execute()
            )
            if result.data:
                return int(result.data[0].get("count", 0))
        except Exception:
            logger.exception("get_usage failed for user_id=%s day=%s", user_id, day)
        return 0

    # ------------------------------------------------------------------
    # Businesses
    # ------------------------------------------------------------------

    def create_business(self, business: Business) -> Business:
        try:
            row: dict[str, Any] = {
                "id": str(business.id),
                "owner_user_id": str(business.owner_user_id),
                "name": business.name,
                "website": business.website,
                "category": business.category.value,
                "description": business.description,
                "contact_email": business.contact_email,
                "country": business.country,
                "city": business.city,
                "sponsorship_status": business.sponsorship_status.value,
                "quality_score": business.quality_score,
                "ai_assessment": business.ai_assessment,
                "reviewed_by": str(business.reviewed_by) if business.reviewed_by else None,
                "reviewed_at": business.reviewed_at.isoformat() if business.reviewed_at else None,
                "review_note": business.review_note,
                "created_at": business.created_at.isoformat(),
            }
            self._table("businesses").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("create_business failed for id=%s", business.id)
        return business

    def get_business(self, business_id: UUID) -> Business | None:
        try:
            result = (
                self._table("businesses")
                .select("*")
                .eq("id", str(business_id))
                .execute()
            )
            if result.data:
                return _row_to_business(result.data[0])
        except Exception:
            logger.exception("get_business failed for id=%s", business_id)
        return None

    def get_business_by_owner(self, owner_user_id: UUID) -> Business | None:
        try:
            result = (
                self._table("businesses")
                .select("*")
                .eq("owner_user_id", str(owner_user_id))
                .execute()
            )
            if result.data:
                return _row_to_business(result.data[0])
        except Exception:
            logger.exception("get_business_by_owner failed for owner_user_id=%s", owner_user_id)
        return None

    def update_business(self, business: Business) -> Business:
        try:
            row: dict[str, Any] = {
                "id": str(business.id),
                "owner_user_id": str(business.owner_user_id),
                "name": business.name,
                "website": business.website,
                "category": business.category.value,
                "description": business.description,
                "contact_email": business.contact_email,
                "country": business.country,
                "city": business.city,
                "sponsorship_status": business.sponsorship_status.value,
                "quality_score": business.quality_score,
                "ai_assessment": business.ai_assessment,
                "reviewed_by": str(business.reviewed_by) if business.reviewed_by else None,
                "reviewed_at": business.reviewed_at.isoformat() if business.reviewed_at else None,
                "review_note": business.review_note,
                "created_at": business.created_at.isoformat(),
            }
            self._table("businesses").upsert(row, on_conflict="id").execute()
        except Exception:
            logger.exception("update_business failed for id=%s", business.id)
        return business

    def list_businesses(self, status: SponsorshipStatus | None = None) -> list[Business]:
        try:
            query = self._table("businesses").select("*")
            if status is not None:
                query = query.eq("sponsorship_status", status.value)
            result = query.execute()
            if result.data:
                rows = sorted(result.data, key=lambda r: r.get("created_at", ""), reverse=True)
                return [_row_to_business(r) for r in rows]
        except Exception:
            logger.exception("list_businesses failed (status=%s)", status)
        return []

    def list_approved_sponsored(
        self, country: str | None = None, category: str | None = None
    ) -> list[Business]:
        try:
            query = (
                self._table("businesses")
                .select("*")
                .eq("sponsorship_status", SponsorshipStatus.approved.value)
            )
            if country:
                query = query.eq("country", country)
            if category:
                query = query.eq("category", category)
            result = query.execute()
            if result.data:
                return [_row_to_business(r) for r in result.data]
        except Exception:
            logger.exception(
                "list_approved_sponsored failed (country=%s, category=%s)", country, category
            )
        return []
