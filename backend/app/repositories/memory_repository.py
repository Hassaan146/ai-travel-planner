"""In-memory repository — the zero-dependency fallback (GoF: Repository).

Lets the entire app run end to end with no Supabase project. Thread-safe enough for the
single-process MVP dev/demo path. When Supabase env vars are present the factory swaps in
`SupabaseRepository` instead — callers never change.
"""

from __future__ import annotations

from datetime import datetime
from threading import RLock
from typing import Any
from uuid import UUID

from app.core.logging import get_logger
from app.domain.interfaces import TravelRepository
from app.models.alerts import TripAlert, TripAlertCreate
from app.models.email import EmailNotificationRecord
from app.models.travel import (
    RecommendationPackage,
    RecommendationResponse,
    TravelRequestRead,
)
from app.services.destination_store import load_destinations

logger = get_logger("app.repo.memory")


class InMemoryRepository(TravelRepository):
    def __init__(self) -> None:
        self._lock = RLock()
        self._requests: dict[UUID, TravelRequestRead] = {}
        self._responses: dict[UUID, RecommendationResponse] = {}
        self._packages: dict[UUID, RecommendationPackage] = {}
        self._emails: list[EmailNotificationRecord] = []
        self._alerts: list[TripAlert] = []

    # --- Travel requests ---
    def save_travel_request(self, request: TravelRequestRead) -> TravelRequestRead:
        with self._lock:
            self._requests[request.id] = request
        return request

    def get_travel_request(self, request_id: UUID) -> TravelRequestRead | None:
        return self._requests.get(request_id)

    # --- Destinations ---
    def list_destinations(self) -> list[dict[str, Any]]:
        return load_destinations()

    # --- Recommendations ---
    def save_recommendation_response(self, response: RecommendationResponse) -> RecommendationResponse:
        with self._lock:
            self._responses[response.request.id] = response
            for package in response.packages:
                self._packages[package.id] = package
        return response

    def get_recommendation_response(self, request_id: UUID) -> RecommendationResponse | None:
        return self._responses.get(request_id)

    def get_recommendation_package(self, recommendation_id: UUID) -> RecommendationPackage | None:
        return self._packages.get(recommendation_id)

    # --- Email ---
    def record_email_notification(self, record: EmailNotificationRecord) -> EmailNotificationRecord:
        with self._lock:
            self._emails.append(record)
        return record

    # --- Trip alerts ---
    def create_trip_alert(self, alert: TripAlertCreate) -> TripAlert:
        created = TripAlert(**alert.model_dump())
        with self._lock:
            self._alerts.append(created)
        return created

    def list_trip_alerts(self, recommendation_id: UUID | None = None) -> list[TripAlert]:
        if recommendation_id is None:
            return list(self._alerts)
        return [a for a in self._alerts if a.recommendation_id == recommendation_id]

    # --- Audit ---
    def write_audit_log(
        self,
        *,
        action: str,
        entity_type: str,
        entity_id: str | None = None,
        actor_type: str = "system",
        actor_id: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> None:
        # In-memory mode logs audit events rather than persisting them.
        logger.info(
            "AUDIT actor=%s/%s action=%s entity=%s/%s meta=%s",
            actor_type, actor_id, action, entity_type, entity_id, metadata or {},
        )
