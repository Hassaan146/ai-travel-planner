from enum import Enum
from uuid import UUID

from pydantic import BaseModel, EmailStr


class EmailType(str, Enum):
    recommendation_confirmation = "recommendation_confirmation"
    pre_trip_reminder = "pre_trip_reminder"
    flight_disruption_alert = "flight_disruption_alert"
    hotel_disruption_alert = "hotel_disruption_alert"


class EmailRequest(BaseModel):
    recipient_email: EmailStr
    email_type: EmailType = EmailType.recommendation_confirmation
    recommendation_id: UUID | None = None
    subject: str | None = None
    message: str | None = None


class EmailResponse(BaseModel):
    status: str
    provider_message_id: str | None = None
    error_message: str | None = None

