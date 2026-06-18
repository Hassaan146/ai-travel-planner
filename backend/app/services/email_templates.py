"""Email body templates (GoF: Strategy + Factory; blueprint §14).

One template per `EmailType`. Each returns (subject, text). Bodies are plain text only —
no untrusted AI/user content is rendered as HTML, eliminating an XSS vector (security
doc §11). Missing context falls back to safe generic copy.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from app.models.email import EmailType


class EmailTemplate(ABC):
    subject: str

    @abstractmethod
    def render(self, ctx: dict[str, Any]) -> tuple[str, str]:
        """Return (subject, text_body)."""


class RecommendationConfirmation(EmailTemplate):
    subject = "Your AI travel recommendations are ready"

    def render(self, ctx: dict[str, Any]) -> tuple[str, str]:
        dest = ctx.get("destination_name", "your top destination")
        body = (
            "Hi,\n\n"
            "Your travel recommendation package has been saved.\n\n"
            f"Top destination: {dest}\n"
            f"Package type: {ctx.get('package_type', 'Best balanced option')}\n"
            f"Estimated budget: {ctx.get('estimated_budget', 'see package')}\n"
            f"Main strength: {ctx.get('main_strength', 'strong overall fit')}\n"
            f"Main tradeoff: {ctx.get('main_tradeoff', 'see package detail')}\n\n"
            "Open your package to review sources and tradeoffs.\n"
            "Estimates only — verify visa, flights, and prices before booking.\n"
        )
        return self.subject, body


class SavedPackageConfirmation(RecommendationConfirmation):
    subject = "Your travel package is saved"


class PreTripReminder(EmailTemplate):
    subject = "Trip reminder: time to confirm your plans"

    def render(self, ctx: dict[str, Any]) -> tuple[str, str]:
        body = (
            "Hi,\n\n"
            f"Your planned trip to {ctx.get('destination_name', 'your destination')} "
            f"({ctx.get('travel_month', 'your selected month')}) is approaching.\n\n"
            "Now is a good time to:\n"
            "- Re-check visa requirements with an official source.\n"
            "- Confirm flight and hotel availability and prices.\n"
            "- Review the latest safety guidance.\n\n"
            "Open your package to refresh sources.\n"
        )
        return self.subject, body


class DisruptionAlert(EmailTemplate):
    subject = "Travel alert for your saved trip"

    def render(self, ctx: dict[str, Any]) -> tuple[str, str]:
        title = ctx.get("alert_title", "A change may affect your trip")
        body = (
            "Hi,\n\n"
            f"{title}\n\n"
            f"{ctx.get('alert_message', 'A possible disruption was detected for your saved trip.')}\n\n"
            "What to do:\n"
            "- Check the airline or hotel source directly for the latest status.\n"
            "- Consider an alternative travel date or a backup destination if needed.\n\n"
            "This is an automated alert. Always verify with the official provider.\n"
        )
        return ctx.get("alert_title", self.subject), body


_REGISTRY: dict[EmailType, EmailTemplate] = {
    EmailType.recommendation_confirmation: RecommendationConfirmation(),
    EmailType.saved_package_confirmation: SavedPackageConfirmation(),
    EmailType.pre_trip_reminder: PreTripReminder(),
    EmailType.flight_disruption_alert: DisruptionAlert(),
    EmailType.hotel_disruption_alert: DisruptionAlert(),
    EmailType.itinerary_warning: DisruptionAlert(),
}


def render_email(email_type: EmailType, ctx: dict[str, Any]) -> tuple[str, str]:
    template = _REGISTRY.get(email_type, _REGISTRY[EmailType.recommendation_confirmation])
    return template.render(ctx)
