"""Email models (blueprint §14 email-only notification system)."""

from datetime import UTC, datetime
from enum import Enum
from uuid import UUID, uuid4

from pydantic import BaseModel, EmailStr, Field


def _now() -> datetime:
    return datetime.now(UTC)


class EmailType(str, Enum):
    recommendation_confirmation = "recommendation_confirmation"
    saved_package_confirmation = "saved_package_confirmation"
    pre_trip_reminder = "pre_trip_reminder"
    flight_disruption_alert = "flight_disruption_alert"
    hotel_disruption_alert = "hotel_disruption_alert"
    itinerary_warning = "itinerary_warning"


class EmailRequest(BaseModel):
    recipient_email: EmailStr
    email_type: EmailType = EmailType.recommendation_confirmation
    recommendation_id: UUID | None = None
    request_id: UUID | None = None
    # Optional caller-provided overrides; templates supply defaults otherwise.
    subject: str | None = Field(default=None, max_length=200)
    message: str | None = Field(default=None, max_length=4000)


# Blueprint §11 public alias — both names resolve to the same model.
EmailNotificationRequest = EmailRequest


class EmailResponse(BaseModel):
    status: str
    provider_message_id: str | None = None
    error_message: str | None = None


class EmailNotificationRecord(BaseModel):
    """Persisted row in `email_notifications` (blueprint §12)."""

    id: UUID = Field(default_factory=uuid4)
    user_id: UUID | None = None
    request_id: UUID | None = None
    recommendation_id: UUID | None = None
    email_type: EmailType
    recipient_email: str
    subject: str
    status: str
    provider_message_id: str | None = None
    error_message: str | None = None
    sent_at: datetime | None = None
    created_at: datetime = Field(default_factory=_now)
