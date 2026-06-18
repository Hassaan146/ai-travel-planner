"""AccountRepository factory (GoF: Abstract Factory; GRASP: Protected Variations).

Supabase when configured and constructible, else in-memory. The chosen repository is
cached and seeded with demo accounts once at first resolution.
"""

from __future__ import annotations

from functools import lru_cache

from app.core.config import settings
from app.core.logging import get_logger
from app.domain.account_interfaces import AccountRepository
from app.repositories.memory_account_repository import (
    InMemoryAccountRepository,
    seed_demo_accounts,
)

logger = get_logger("app.repo.account.factory")


@lru_cache(maxsize=1)
def get_account_repository() -> AccountRepository:
    repo: AccountRepository
    if settings.supabase_configured:
        try:
            from app.repositories.supabase_account_repository import SupabaseAccountRepository

            repo = SupabaseAccountRepository()
            logger.info("Account backend: Supabase")
        except Exception:  # pragma: no cover - never block boot on DB wiring
            logger.exception("Supabase account repo init failed; using in-memory")
            repo = InMemoryAccountRepository()
    else:
        repo = InMemoryAccountRepository()
        logger.info("Account backend: in-memory")

    seed_demo_accounts(repo)
    return repo
