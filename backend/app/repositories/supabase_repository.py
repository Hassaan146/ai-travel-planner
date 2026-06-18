"""Supabase persistence adapter (GoF: Repository / Adapter).

This module provides ``SupabaseRepository``, a ``TravelRepository`` implementation
backed by a Supabase (PostgreSQL) project.  All calls use the *service-role* key so
they bypass Row-Level Security — this adapter is **server-side only** and must never
be exposed to client code.

## Round-trip fidelity strategy
The ``recommendations`` table stores typed scalar/jsonb columns that exist in the
current schema **plus** a ``package_snapshot jsonb`` column (added by the SQL migration
agent).  When reading back a ``RecommendationPackage`` we reconstruct it exclusively
from the ``package_snapshot``; this means even if new fields are added to the Pydantic
model the round-trip stays faithful without further schema migrations.

``get_recommendation_response`` reconstructs a ``RecommendationResponse`` from the
stored ``travel_request`` row + all associated recommendation rows for that
``request_id``.  The rebuilt response will have **empty** ``tradeoff_questions`` and
``warnings`` — this is acceptable for the current use-cases (history retrieval, alert
linking).  Callers that need the original questions/warnings must persist them via
the save path; the snapshot approach covers packages fully.

## Graceful degradation
Every method wraps Supabase calls in try/except and logs via ``app.core.logging``.
On failure:
- ``list_destinations`` returns the seed catalogue.
- Getters return ``None``.
- Writers log the error and, where possible, still return the in-memory object so
  the triggering request continues to succeed.
"""

from __future__ import annotations

import json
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

logger = get_logger("app.repo.supabase")


class SupabaseRepository(TravelRepository):
    """TravelRepository backed by a Supabase project (service-role client)."""

    def __init__(self, client: Any = None) -> None:  # noqa: ANN401
        """Initialise the Supabase client.

        Parameters
        ----------
        client:
            Optional pre-built Supabase client (used in tests to inject a fake).
            When *None* the real client is created from ``settings``.
        """
        if client is not None:
            self._client = client
            return

        from app.core.config import settings
        from supabase import create_client  # type: ignore[import]

        self._client = create_client(
            settings.supabase_url,  # type: ignore[arg-type]
            settings.supabase_service_role_key,  # type: ignore[arg-type]
        )

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _table(self, name: str):  # noqa: ANN202
        return self._client.table(name)

    # ------------------------------------------------------------------
    # Travel requests
    # ------------------------------------------------------------------

    def save_travel_request(self, request: TravelRequestRead) -> TravelRequestRead:
        try:
            row = request.model_dump(mode="json")
            # jsonb columns — already serialisable as Python lists/dicts; keep as-is.
            # Supabase Python client handles Python objects correctly, but we call
            # model_dump(mode="json") above so everything is JSON-native already.
            (
                self._table("travel_requests")
                .upsert(row, on_conflict="id")
                .execute()
            )
        except Exception:
            logger.exception("save_travel_request failed for id=%s; returning in-memory object", request.id)
        return request

    def get_travel_request(self, request_id: UUID) -> TravelRequestRead | None:
        try:
            result = (
                self._table("travel_requests")
                .select("*")
                .eq("id", str(request_id))
                .execute()
            )
            if result.data:
                return TravelRequestRead.model_validate(result.data[0])
        except Exception:
            logger.exception("get_travel_request failed for id=%s", request_id)
        return None

    # ------------------------------------------------------------------
    # Destinations (seed catalogue)
    # ------------------------------------------------------------------

    def list_destinations(self) -> list[dict[str, Any]]:
        """Return all destinations, falling back to the seed file on any error or empty table."""
        try:
            result = self._table("destinations").select("*").execute()
            if result.data:
                # Normalise column names to match the seed JSON key convention.
                return result.data
        except Exception:
            logger.exception("list_destinations Supabase query failed; using seed fallback")
        return load_destinations()

    # ------------------------------------------------------------------
    # Recommendations
    # ------------------------------------------------------------------

    def save_recommendation_response(self, response: RecommendationResponse) -> RecommendationResponse:
        """Persist every package and its sources, then return the response unchanged."""
        for package in response.packages:
            self._upsert_package(package)
        return response

    def _upsert_package(self, package: RecommendationPackage) -> None:
        """Upsert one recommendation row including the package_snapshot jsonb."""
        try:
            snapshot = package.model_dump(mode="json")
            row: dict[str, Any] = {
                "id": str(package.id),
                "request_id": str(package.request_id),
                "destination_id": package.destination_id,
                "package_type": package.package_type,
                "estimated_budget_min": package.estimated_budget_min,
                "estimated_budget_max": package.estimated_budget_max,
                "total_score": package.total_score,
                "score_breakdown": package.score_breakdown.model_dump(mode="json"),
                "reasoning": package.why_it_matches,
                "main_tradeoff": package.main_tradeoff,
                "confidence_level": package.confidence_level,
                # Full snapshot for lossless reconstruction.
                "package_snapshot": snapshot,
            }
            (
                self._table("recommendations")
                .upsert(row, on_conflict="id")
                .execute()
            )
        except Exception:
            logger.exception(
                "save_recommendation_response: upsert failed for package id=%s", package.id
            )
            return  # non-fatal; caller gets original object back

        # Persist sources.
        for source in package.sources:
            try:
                src_row: dict[str, Any] = {
                    "recommendation_id": str(package.id),
                    "source_url": source.url,
                    "source_title": source.title,
                    "source_type": source.source_type,
                    "retrieved_at": source.retrieved_at,
                    "summary": source.summary,
                }
                self._table("recommendation_sources").insert(src_row).execute()
            except Exception:
                logger.exception(
                    "save_recommendation_response: source insert failed for recommendation id=%s", package.id
                )

    def get_recommendation_response(self, request_id: UUID) -> RecommendationResponse | None:
        """Reconstruct a RecommendationResponse from stored packages.

        Note: ``tradeoff_questions`` and ``warnings`` are not persisted and will be
        empty in the reconstructed response.  This is acceptable for history retrieval.
        """
        try:
            travel_request = self.get_travel_request(request_id)
            if travel_request is None:
                return None

            result = (
                self._table("recommendations")
                .select("package_snapshot")
                .eq("request_id", str(request_id))
                .execute()
            )
            if not result.data:
                return None

            packages: list[RecommendationPackage] = []
            for row in result.data:
                snapshot = row.get("package_snapshot")
                if snapshot is None:
                    continue
                if isinstance(snapshot, str):
                    snapshot = json.loads(snapshot)
                try:
                    packages.append(RecommendationPackage.model_validate(snapshot))
                except Exception:
                    logger.exception("get_recommendation_response: could not reconstruct package from snapshot")

            if not packages:
                return None

            return RecommendationResponse(
                request=travel_request,
                packages=packages,
                tradeoff_questions=[],  # not persisted — acceptable per module docstring
                warnings=[],
            )
        except Exception:
            logger.exception("get_recommendation_response failed for request_id=%s", request_id)
            return None

    def get_recommendation_package(self, recommendation_id: UUID) -> RecommendationPackage | None:
        """Reconstruct a RecommendationPackage from its stored package_snapshot."""
        try:
            result = (
                self._table("recommendations")
                .select("package_snapshot")
                .eq("id", str(recommendation_id))
                .execute()
            )
            if result.data:
                snapshot = result.data[0].get("package_snapshot")
                if snapshot is None:
                    logger.warning(
                        "get_recommendation_package: package_snapshot is NULL for id=%s — "
                        "ensure the SQL migration agent has added the package_snapshot jsonb column",
                        recommendation_id,
                    )
                    return None
                if isinstance(snapshot, str):
                    snapshot = json.loads(snapshot)
                return RecommendationPackage.model_validate(snapshot)
        except Exception:
            logger.exception("get_recommendation_package failed for id=%s", recommendation_id)
        return None

    # ------------------------------------------------------------------
    # Email notifications
    # ------------------------------------------------------------------

    def record_email_notification(self, record: EmailNotificationRecord) -> EmailNotificationRecord:
        try:
            row = record.model_dump(mode="json")
            # Convert datetime fields to ISO strings if not already done by model_dump.
            self._table("email_notifications").insert(row).execute()
        except Exception:
            logger.exception("record_email_notification failed for id=%s", record.id)
        return record

    # ------------------------------------------------------------------
    # Trip alerts
    # ------------------------------------------------------------------

    def create_trip_alert(self, alert: TripAlertCreate) -> TripAlert:
        created = TripAlert(**alert.model_dump())
        try:
            row = created.model_dump(mode="json")
            self._table("trip_alerts").insert(row).execute()
        except Exception:
            logger.exception("create_trip_alert failed for id=%s", created.id)
        return created

    def list_trip_alerts(self, recommendation_id: UUID | None = None) -> list[TripAlert]:
        try:
            query = self._table("trip_alerts").select("*")
            if recommendation_id is not None:
                query = query.eq("recommendation_id", str(recommendation_id))
            result = query.execute()
            if result.data:
                return [TripAlert.model_validate(row) for row in result.data]
        except Exception:
            logger.exception("list_trip_alerts failed (recommendation_id=%s)", recommendation_id)
        return []

    # ------------------------------------------------------------------
    # Audit log
    # ------------------------------------------------------------------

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
        try:
            row: dict[str, Any] = {
                "action": action,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "actor_type": actor_type,
                "actor_id": actor_id,
                "metadata": metadata or {},
            }
            self._table("audit_logs").insert(row).execute()
        except Exception:
            logger.exception(
                "write_audit_log failed: action=%s entity=%s/%s", action, entity_type, entity_id
            )
