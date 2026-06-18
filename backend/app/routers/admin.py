"""Admin router (SAAS_SPEC §6). All endpoints require admin role.

Endpoints:
  GET  /api/admin/stats                          -> counts (users by plan/role, businesses by status, revenue)
  GET  /api/admin/users                          -> list[User]
  GET  /api/admin/businesses?status=under_review -> review queue (list[Business])
  POST /api/admin/businesses/{id}/review {decision,note} -> approve|reject Business
"""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.auth import require_admin
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import User
from app.models.business import AdminReviewRequest, Business, SponsorshipStatus
from app.services import admin_service

router = APIRouter()


@router.get("/stats")
def get_stats(
    _admin: User = Depends(require_admin),
    repo: AccountRepository = Depends(get_account_repo),
) -> dict:
    """Aggregate platform stats: user counts by plan/role, businesses by status, total revenue."""
    return admin_service.get_stats(repo)


@router.get("/users", response_model=list[User])
def list_users(
    _admin: User = Depends(require_admin),
    repo: AccountRepository = Depends(get_account_repo),
) -> list[User]:
    """List all users (password_hash stripped)."""
    return admin_service.list_users_public(repo)


@router.get("/businesses", response_model=list[Business])
def list_businesses(
    status: SponsorshipStatus | None = Query(
        default=None,
        description="Filter by sponsorship status (e.g. under_review)",
    ),
    _admin: User = Depends(require_admin),
    repo: AccountRepository = Depends(get_account_repo),
) -> list[Business]:
    """List businesses, optionally filtered by status. under_review is the key review queue."""
    return repo.list_businesses(status=status)


@router.post("/businesses/{business_id}/review", response_model=Business)
def review_business(
    business_id: UUID,
    review: AdminReviewRequest,
    admin: User = Depends(require_admin),
    repo: AccountRepository = Depends(get_account_repo),
) -> Business:
    """Apply approve or reject decision to a business."""
    return admin_service.apply_review(business_id, review, admin.id, repo)
