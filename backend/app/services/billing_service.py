"""Billing service — subscribe, cancel, query (SAAS_SPEC §6, §8).

Orchestrates: BillingGateway (charge) + AccountRepository (persist).
All billing is simulated by default; swapping to Stripe requires only a new
BillingGateway implementation — no changes here (GoF: Strategy / Adapter).
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from app.core.config import settings
from app.core.errors import AppError, NotFoundError
from app.domain.account_interfaces import AccountRepository
from app.domain.interfaces import BillingGateway
from app.models.accounts import (
    BillingResult,
    Invoice,
    Plan,
    Subscription,
    SubscriptionStatus,
    User,
    UserInDB,
)


class SubscriptionError(AppError):
    status_code = 400
    client_message = "Subscription request could not be completed."


def subscribe(
    user: User,
    plan: Plan,
    repo: AccountRepository,
    gateway: BillingGateway,
) -> BillingResult:
    """Charge the user and activate the requested plan.

    Downgrading to `free` delegates to :func:`cancel`.
    """
    if plan == Plan.free:
        # "Upgrading" to free == cancel the active paid subscription.
        sub = _cancel_active(user, repo)
        # Create a zero-charge invoice to keep audit trail consistent.
        invoice = _create_invoice(user, sub, amount_usd=0, repo=repo)
        updated_user = _set_user_plan(user, Plan.free, repo)
        return BillingResult(subscription=sub, invoice=invoice, user=updated_user)

    price = settings.plan_prices_usd[plan.value]
    status, provider_ref = gateway.charge(
        user_id=str(user.id),
        amount_usd=price,
        description=f"{plan.value.capitalize()} plan subscription",
    )

    now = datetime.now(UTC)
    period_end = now + timedelta(days=30)

    # Cancel any existing active subscription first.
    existing = repo.get_active_subscription(user.id)
    if existing:
        existing = existing.model_copy(update={"status": SubscriptionStatus.canceled})
        repo.update_subscription(existing)

    sub = Subscription(
        user_id=user.id,
        plan=plan,
        price_usd=price,
        provider=gateway.provider,
        provider_ref=provider_ref,
        current_period_end=period_end,
    )
    sub = repo.create_subscription(sub)

    invoice = _create_invoice(user, sub, amount_usd=price, repo=repo)
    updated_user = _set_user_plan(user, plan, repo)

    return BillingResult(subscription=sub, invoice=invoice, user=updated_user)


def cancel(user: User, repo: AccountRepository) -> Subscription:
    """Cancel the active subscription and downgrade the user to free."""
    sub = _cancel_active(user, repo)
    _set_user_plan(user, Plan.free, repo)
    return sub


def get_active_subscription(user: User, repo: AccountRepository) -> Subscription | None:
    return repo.get_active_subscription(user.id)


def list_invoices(user: User, repo: AccountRepository) -> list[Invoice]:
    return repo.list_invoices(user.id)


# ---- helpers ----

def _cancel_active(user: User, repo: AccountRepository) -> Subscription:
    sub = repo.get_active_subscription(user.id)
    if not sub:
        # Create a synthetic canceled stub so callers always get a Subscription back.
        now = datetime.now(UTC)
        sub = Subscription(
            user_id=user.id,
            plan=user.plan,
            price_usd=0,
            status=SubscriptionStatus.canceled,
            current_period_end=now,
        )
        sub = repo.create_subscription(sub)
        return sub
    sub = sub.model_copy(update={"status": SubscriptionStatus.canceled})
    return repo.update_subscription(sub)


def _create_invoice(
    user: User,
    sub: Subscription,
    amount_usd: int,
    repo: AccountRepository,
) -> Invoice:
    now = datetime.now(UTC)
    invoice = Invoice(
        user_id=user.id,
        subscription_id=sub.id,
        amount_usd=amount_usd,
        plan=sub.plan,
        provider=sub.provider,
        period_start=now,
        period_end=sub.current_period_end,
    )
    return repo.create_invoice(invoice)


def _set_user_plan(user: User, plan: Plan, repo: AccountRepository) -> User:
    stored = repo.get_user_by_id(user.id)
    if not stored:
        raise NotFoundError("User not found.")
    updated = stored.model_copy(update={"plan": plan})
    repo.update_user(updated)
    return User(**updated.model_dump(exclude={"password_hash"}))
