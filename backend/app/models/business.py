"""Business + sponsorship models (SAAS_SPEC §3, §4).

Businesses are B2B sponsors with NO free tier — an active sponsorship subscription is
required before submission (enforced in the service layer).
"""

from datetime import UTC, datetime
from enum import Enum
from uuid import UUID, uuid4

from pydantic import BaseModel, EmailStr, Field


def _now() -> datetime:
    return datetime.now(UTC)


class BusinessCategory(str, Enum):
    hotel = "hotel"
    flight = "flight"
    tour = "tour"
    other = "other"


class SponsorshipStatus(str, Enum):
    draft = "draft"
    under_review = "under_review"
    approved = "approved"
    rejected = "rejected"


class BusinessCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    website: str | None = Field(default=None, max_length=300)
    category: BusinessCategory = BusinessCategory.hotel
    description: str = Field(min_length=10, max_length=2000)
    contact_email: EmailStr
    country: str = Field(min_length=2, max_length=80)
    city: str | None = Field(default=None, max_length=120)


class Business(BusinessCreate):
    id: UUID = Field(default_factory=uuid4)
    owner_user_id: UUID
    sponsorship_status: SponsorshipStatus = SponsorshipStatus.draft
    quality_score: int | None = None
    ai_assessment: dict | None = None
    reviewed_by: UUID | None = None
    reviewed_at: datetime | None = None
    review_note: str | None = None
    created_at: datetime = Field(default_factory=_now)


class AdminReviewDecision(str, Enum):
    approve = "approve"
    reject = "reject"


class AdminReviewRequest(BaseModel):
    decision: AdminReviewDecision
    note: str | None = Field(default=None, max_length=1000)


class SponsoredListing(BaseModel):
    """An approved business surfaced alongside recommendations (SAAS_SPEC §3)."""

    business_id: UUID
    name: str
    category: BusinessCategory
    country: str
    city: str | None = None
    website: str | None = None
    quality_score: int | None = None
    blurb: str
