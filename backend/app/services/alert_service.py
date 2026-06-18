"""Trip alert orchestration (blueprint §15 error-handling, §14 disruption emails).

For the MVP, disruptions are manually/mock-triggered via POST /api/trip-alerts/check. The
service creates a `trip_alerts` row and (optionally) sends a disruption email, recording
both. Real monitoring jobs can later call `raise_alert` with the same contract.
"""

from __future__ import annotations

from app.core.logging import get_logger
from app.domain.interfaces import TravelRepository
from app.models.alerts import (
    AlertType,
    TripAlertCheckRequest,
    TripAlertCheckResponse,
    TripAlertCreate,
)
from app.models.email import EmailRequest, EmailType
from app.services.email_service import dispatch_email

logger = get_logger("app.alerts")

# Map an alert type to its email channel + default copy.
_ALERT_EMAIL_MAP = {
    AlertType.flight_disruption: (EmailType.flight_disruption_alert, "Possible flight disruption"),
    AlertType.hotel_disruption: (EmailType.hotel_disruption_alert, "Possible hotel disruption"),
    AlertType.stale_data: (EmailType.itinerary_warning, "Some trip data needs re-checking"),
    AlertType.itinerary_warning: (EmailType.itinerary_warning, "Itinerary warning"),
}

_DEFAULT_MESSAGES = {
    AlertType.flight_disruption: "A flight on your saved trip may be delayed or cancelled. Verify directly with the airline.",
    AlertType.hotel_disruption: "A hotel booking for your saved trip may have changed. Confirm with the provider.",
    AlertType.stale_data: "Safety or pricing data for your destination may be out of date. Re-open the package to refresh.",
    AlertType.itinerary_warning: "A general warning was raised for your saved itinerary. Please review before travelling.",
}


async def check_trip(payload: TripAlertCheckRequest, repo: TravelRepository) -> TripAlertCheckResponse:
    email_type, title = _ALERT_EMAIL_MAP.get(
        payload.alert_type, (EmailType.itinerary_warning, "Itinerary warning")
    )
    message = _DEFAULT_MESSAGES.get(payload.alert_type, "A trip warning was raised.")

    alert = repo.create_trip_alert(
        TripAlertCreate(
            recommendation_id=payload.recommendation_id,
            alert_type=payload.alert_type,
            severity=payload.severity,
            title=title,
            message=message,
        )
    )
    repo.write_audit_log(
        action="trip_alert.create",
        entity_type="trip_alert",
        entity_id=str(alert.id),
        metadata={"type": payload.alert_type.value, "severity": payload.severity.value},
    )

    email_status: str | None = None
    if payload.notify_email:
        result = await dispatch_email(
            EmailRequest(
                recipient_email=payload.notify_email,
                email_type=email_type,
                recommendation_id=payload.recommendation_id,
            ),
            repo,
            context={"alert_title": title, "alert_message": message},
        )
        email_status = result.status

    return TripAlertCheckResponse(alerts=[alert], email_status=email_status)
