"""FastAPI dependency providers (GRASP: Low Coupling via injection)."""

from app.domain.account_interfaces import AccountRepository
from app.domain.interfaces import TravelRepository
from app.repositories.account_factory import get_account_repository
from app.repositories.factory import get_repository


def get_repo() -> TravelRepository:
    """Resolve the active recommendation repository (Supabase when configured, else in-memory)."""
    return get_repository()


def get_account_repo() -> AccountRepository:
    """Resolve the active account repository (Supabase when configured, else in-memory)."""
    return get_account_repository()
