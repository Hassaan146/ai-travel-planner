"""Usage service — daily quota tracking and enforcement (SAAS_SPEC §5).

Provides:
- `get_usage_snapshot`: returns UsageSnapshot for the current user.
- `enforce_and_consume`: checks the daily limit and, if OK, increments the counter.
  Raises a 402 AppError on over-limit.  Called by the recommendations router.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from app.core.config import settings
from app.core.errors import AppError
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Plan, UsageSnapshot, User


class LimitReachedError(AppError):
    status_code = 402
    client_message = "Daily limit reached. Upgrade to Pro."


def _today_key() -> str:
    """UTC date string YYYY-MM-DD used as the daily quota key."""
    return datetime.now(UTC).strftime("%Y-%m-%d")


def _resets_at() -> str:
    """ISO-8601 datetime for midnight UTC tomorrow."""
    tomorrow = (datetime.now(UTC) + timedelta(days=1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    return tomorrow.isoformat()


def get_usage_snapshot(user: User, repo: AccountRepository) -> UsageSnapshot:
    """Return current-day usage snapshot for *user*."""
    plan_key = user.plan.value
    limit = settings.plan_limits[plan_key]
    used = repo.get_usage(user.id, _today_key())
    remaining = max(0, limit - used)
    return UsageSnapshot(
        plan=user.plan,
        limit=limit,
        used=used,
        remaining=remaining,
        resets_at=_resets_at(),
    )


def enforce_and_consume(user: User, repo: AccountRepository) -> None:
    """Check the daily quota and increment on success; raise LimitReachedError if over limit."""
    plan_key = user.plan.value
    limit = settings.plan_limits[plan_key]
    today = _today_key()
    used = repo.get_usage(user.id, today)
    if used >= limit:
        raise LimitReachedError()
    repo.increment_usage(user.id, today)
