"""Trip alert models (blueprint §15 error-handling + §12 `trip_alerts` table)."""

from datetime import UTC, datetime
from enum import Enum
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


def _now() -> datetime:
    return datetime.now(UTC)


class AlertType(str, Enum):
    flight_disruption = "flight_disruption"
    hotel_disruption = "hotel_disruption"
    stale_data = "stale_data"
    itinerary_warning = "itinerary_warning"


class AlertSeverity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class TripAlertCreate(BaseModel):
    recommendation_id: UUID | None = None
    user_id: UUID | None = None
    alert_type: AlertType
    severity: AlertSeverity = AlertSeverity.medium
    title: str = Field(min_length=1, max_length=160)
    message: str = Field(min_length=1, max_length=1000)


class TripAlert(TripAlertCreate):
    id: UUID = Field(default_factory=uuid4)
    status: str = "open"
    created_at: datetime = Field(default_factory=_now)


class TripAlertCheckRequest(BaseModel):
    """Manual/mocked disruption trigger for the MVP (blueprint §14)."""

    recommendation_id: UUID | None = None
    alert_type: AlertType = AlertType.flight_disruption
    severity: AlertSeverity = AlertSeverity.medium
    notify_email: str | None = None


class TripAlertCheckResponse(BaseModel):
    alerts: list[TripAlert] = Field(default_factory=list)
    email_status: str | None = None
