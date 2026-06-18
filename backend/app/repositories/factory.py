"""Repository factory (GoF: Abstract Factory; GRASP: Protected Variations).

Selects the persistence backend at runtime based on configuration. Supabase is used when
its env vars are present and the client constructs successfully; otherwise the app falls
back to the in-memory repository so it always boots. The choice is cached for process life.
"""

from __future__ import annotations

from functools import lru_cache

from app.core.config import settings
from app.core.logging import get_logger
from app.domain.interfaces import TravelRepository
from app.repositories.memory_repository import InMemoryRepository

logger = get_logger("app.repo.factory")


@lru_cache(maxsize=1)
def get_repository() -> TravelRepository:
    if settings.supabase_configured:
        try:
            from app.repositories.supabase_repository import SupabaseRepository

            repo = SupabaseRepository()
            logger.info("Persistence backend: Supabase")
            return repo
        except Exception:  # pragma: no cover - never let DB wiring crash boot
            logger.exception("Supabase init failed; falling back to in-memory repository")

    logger.info("Persistence backend: in-memory (no Supabase configured)")
    return InMemoryRepository()
