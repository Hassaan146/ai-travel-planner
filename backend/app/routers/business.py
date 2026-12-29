"""Business / sponsorship router (SAAS_SPEC §6).

Endpoints:
  POST /api/business            (business role) -> create Business (draft)
  GET  /api/business/me         (business role) -> my Business | null
  POST /api/business/{id}/submit (business role) -> run AI assessment (requires active sponsorship sub)
  GET  /api/business/sponsored?country=&category= -> list[SponsoredListing] (public, no auth)
"""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.auth import get_current_user, require_role
from app.core.config import settings
from app.core.errors import AppError, NotFoundError
from app.dependencies import get_account_repo
from app.domain.account_interfaces import AccountRepository
from app.models.accounts import Role, User
from app.models.business import Business, BusinessCreate, SponsoredListing, SponsorshipStatus
from app.services import sponsorship_service

router = APIRouter()


class PaymentRequiredError(AppError):
    status_code = 402
    client_message = (
        f"Active sponsorship subscription required (${settings.sponsorship_fee_usd}/mo)."
    )


# ---------- helpers ----------

def _to_sponsored_listing(business: Business) -> SponsoredListing:
    """Build a public SponsoredListing blurb from an approved Business."""
    blurb = (
        f"{business.name} is a {business.category.value} partner located in "
        f"{business.city or business.country}, {business.country}. "
        f"{business.description[:120].rstrip()}…"
        if len(business.description) > 120
        else business.description
    )
    return SponsoredListing(
        business_id=business.id,
        name=business.name,
        category=business.category,
        country=business.country,
        city=business.city,
        website=business.website,
        quality_score=business.quality_score,
        blurb=blurb,
    )


# ---------- endpoints ----------

@router.post("", response_model=Business, status_code=201)
def create_business(
    payload: BusinessCreate,
    user: User = Depends(require_role(Role.business)),
    repo: AccountRepository = Depends(get_account_repo),
) -> Business:
    """Create or return the caller's Business in draft status (one per owner)."""
    existing = repo.get_business_by_owner(user.id)
    if existing:
        # Idempotent: return the existing record rather than an error.
        return existing

    business = Business(
        owner_user_id=user.id,
        **payload.model_dump(),
    )
    return repo.create_business(business)


@router.get("/me", response_model=Business | None)
def get_my_business(
    user: User = Depends(require_role(Role.business)),
    repo: AccountRepository = Depends(get_account_repo),
) -> Business | None:
    """Return the caller's business, or null if not yet created."""
    return repo.get_business_by_owner(user.id)


@router.get("/sponsored", response_model=list[SponsoredListing])
def list_sponsored(
    country: str | None = Query(default=None, description="Filter by country name"),
    category: str | None = Query(default=None, description="Filter by category (hotel/flight/tour/other)"),
    repo: AccountRepository = Depends(get_account_repo),
) -> list[SponsoredListing]:
    """Public endpoint — list approved sponsored businesses (no auth required)."""
    businesses = repo.list_approved_sponsored(country=country, category=category)
    return [_to_sponsored_listing(b) for b in businesses]


@router.post("/{business_id}/submit", response_model=Business)
def submit_for_review(
    business_id: UUID,
    user: User = Depends(require_role(Role.business)),
    repo: AccountRepository = Depends(get_account_repo),
) -> Business:
    """Submit a business for AI sponsorship assessment.

    Requires:
    - The caller owns the business.
    - An active sponsorship subscription (else HTTP 402).
    """
    business = repo.get_business(business_id)
    if not business:
        raise NotFoundError(f"Business {business_id} not found.")
    if business.owner_user_id != user.id:
        from app.core.auth import ForbiddenError
        raise ForbiddenError("You do not own this business.")

    # Enforce active sponsorship subscription (SAAS_SPEC §1).
    subscription = repo.get_active_subscription(user.id)
    if not subscription:
        raise PaymentRequiredError()

    # Run the AI assessment pipeline; persists the result.
    return sponsorship_service.assess(business, repo)
