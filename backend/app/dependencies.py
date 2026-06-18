"""FastAPI dependency providers (GRASP: Low Coupling via injection)."""

from app.domain.interfaces import TravelRepository
from app.repositories.factory import get_repository


def get_repo() -> TravelRepository:
    """Resolve the active repository (Supabase when configured, else in-memory)."""
    return get_repository()
