"""Usage router (SAAS_SPEC §5-§6).

GET /api/usage  -> UsageSnapshot   (requires auth)
"""

from fastapi import APIRouter, Depends

from app.core.auth import get_current_user
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import User, UsageSnapshot
from app.services import usage_service

router = APIRouter()


@router.get("", response_model=UsageSnapshot)
def get_usage(
    user: User = Depends(get_current_user),
    repo: AccountRepository = Depends(get_account_repo),
) -> UsageSnapshot:
    """Return today's usage snapshot for the authenticated user."""
    return usage_service.get_usage_snapshot(user, repo)
