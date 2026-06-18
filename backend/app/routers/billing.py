"""Billing router (SAAS_SPEC §6, §8).

POST /api/billing/subscribe   {plan}  -> BillingResult
POST /api/billing/cancel              -> Subscription (canceled)
GET  /api/billing/subscription        -> current Subscription | null
GET  /api/billing/invoices            -> list[Invoice]

All endpoints require auth.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import (
    BillingResult,
    Invoice,
    SubscribeRequest,
    Subscription,
    User,
)
from app.services import billing_service
from app.services.billing_gateway import get_billing_gateway

router = APIRouter()


@router.post("/subscribe", response_model=BillingResult)
def subscribe(
    body: SubscribeRequest,
    user: User = Depends(get_current_user),
    repo: AccountRepository = Depends(get_account_repo),
) -> BillingResult:
    """Charge (simulated) and activate the requested plan for the current user."""
    gateway = get_billing_gateway()
    return billing_service.subscribe(user, body.plan, repo, gateway)


@router.post("/cancel", response_model=Subscription)
def cancel(
    user: User = Depends(get_current_user),
    repo: AccountRepository = Depends(get_account_repo),
) -> Subscription:
    """Cancel the active subscription and downgrade the user to the free plan."""
    return billing_service.cancel(user, repo)


@router.get("/subscription", response_model=Subscription | None)
def get_subscription(
    user: User = Depends(get_current_user),
    repo: AccountRepository = Depends(get_account_repo),
) -> Subscription | None:
    """Return the current active subscription, or null if none."""
    return billing_service.get_active_subscription(user, repo)


@router.get("/invoices", response_model=list[Invoice])
def list_invoices(
    user: User = Depends(get_current_user),
    repo: AccountRepository = Depends(get_account_repo),
) -> list[Invoice]:
    """Return the billing history for the current user."""
    return billing_service.list_invoices(user, repo)
