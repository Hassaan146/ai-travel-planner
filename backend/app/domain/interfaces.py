"""Domain interfaces — the abstraction seam (GRASP: Protected Variations / Indirection).

Concrete adapters (in-memory, Supabase, Tavily, Resend, Anthropic) implement these so the
rest of the app depends on stable contracts, not vendor SDKs. This is what lets the system
run end to end with zero external keys and progressively upgrade as keys are supplied.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID

from app.models.alerts import TripAlert, TripAlertCreate
from app.models.email import EmailNotificationRecord
from app.models.travel import (
    RecommendationPackage,
    RecommendationResponse,
    SourceReference,
    TravelRequestRead,
)


class TravelRepository(ABC):
    """Persistence boundary for the recommendation domain (GoF: Repository)."""

    # --- Travel requests ---
    @abstractmethod
    def save_travel_request(self, request: TravelRequestRead) -> TravelRequestRead: ...

    @abstractmethod
    def get_travel_request(self, request_id: UUID) -> TravelRequestRead | None: ...

    # --- Destinations (seed catalogue) ---
    @abstractmethod
    def list_destinations(self) -> list[dict[str, Any]]: ...

    # --- Recommendations ---
    @abstractmethod
    def save_recommendation_response(self, response: RecommendationResponse) -> RecommendationResponse: ...

    @abstractmethod
    def get_recommendation_response(self, request_id: UUID) -> RecommendationResponse | None: ...

    @abstractmethod
    def get_recommendation_package(self, recommendation_id: UUID) -> RecommendationPackage | None: ...

    # --- Email notifications ---
    @abstractmethod
    def record_email_notification(self, record: EmailNotificationRecord) -> EmailNotificationRecord: ...

    # --- Trip alerts ---
    @abstractmethod
    def create_trip_alert(self, alert: TripAlertCreate) -> TripAlert: ...

    @abstractmethod
    def list_trip_alerts(self, recommendation_id: UUID | None = None) -> list[TripAlert]: ...

    # --- Audit log (Enterprise blueprint §11: auditability) ---
    @abstractmethod
    def write_audit_log(
        self,
        *,
        action: str,
        entity_type: str,
        entity_id: str | None = None,
        actor_type: str = "system",
        actor_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> None: ...


class LLMClient(ABC):
    """Text-generation boundary (GoF: Adapter). Implementations must be cost-bounded."""

    @property
    @abstractmethod
    def available(self) -> bool:
        """True when a real provider is configured; False routes callers to fallbacks."""

    @abstractmethod
    def complete(self, *, system: str, prompt: str, max_tokens: int | None = None) -> str | None:
        """Return generated text, or None on failure (callers must degrade gracefully)."""


class ResearchGateway(ABC):
    """Live web-research boundary (GoF: Adapter). Output is treated as untrusted."""

    @abstractmethod
    def fetch_sources(self, destination: dict[str, Any]) -> list[SourceReference]: ...


class EmailGateway(ABC):
    """Transactional email boundary (GoF: Adapter)."""

    @abstractmethod
    async def send(self, *, to: str, subject: str, text: str, html: str | None = None) -> tuple[str, str | None, str | None]:
        """Return (status, provider_message_id, error_message)."""


class BillingGateway(ABC):
    """Payment boundary (GoF: Adapter) — Stripe-ready seam (SAAS_SPEC §8).

    `SimulatedBillingGateway` activates plans instantly with realistic records; a
    `StripeBillingGateway` can be dropped in later with no schema/UI change.
    """

    provider: str

    @abstractmethod
    def charge(self, *, user_id: str, amount_usd: int, description: str) -> tuple[str, str]:
        """Return (status, provider_ref). status is 'paid' on success."""
