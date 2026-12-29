"""Billing gateways (GoF: Adapter) — simulated now, Stripe-ready later (SAAS_SPEC §8)."""

from __future__ import annotations

from functools import lru_cache
from uuid import uuid4

from app.core.logging import get_logger
from app.domain.interfaces import BillingGateway

logger = get_logger("app.billing")


class SimulatedBillingGateway(BillingGateway):
    """Activates plans instantly and returns a realistic provider reference. No real charge."""

    provider = "simulated"

    def charge(self, *, user_id: str, amount_usd: int, description: str) -> tuple[str, str]:
        ref = f"sim_{uuid4().hex[:24]}"
        logger.info("SIMULATED charge $%s for user=%s (%s) -> %s", amount_usd, user_id, description, ref)
        return "paid", ref


# A StripeBillingGateway implementing the same interface can be selected here later
# (read settings.stripe_secret_key) with no change to services, schema, or UI.
@lru_cache(maxsize=1)
def get_billing_gateway() -> BillingGateway:
    return SimulatedBillingGateway()
