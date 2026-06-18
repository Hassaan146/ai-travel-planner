"""Recommendation orchestration Facade (GoF: Facade; GRASP: Controller delegate).

Single entry point the routers call. Coordinates the LangGraph compute pipeline with the
persistence Repository and audit logging, so HTTP handlers stay thin and hold no business
logic. The graph itself is pure compute; persistence lives here.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

from app.agents.recommendation_graph import run_recommendation_graph
from app.core.errors import NotFoundError
from app.core.logging import get_logger
from app.domain.interfaces import TravelRepository
from app.models.travel import (
    RecommendationResponse,
    RefineRequest,
    TravelRequestCreate,
    TravelRequestRead,
)

logger = get_logger("app.recommendation")


def create_travel_request(payload: TravelRequestCreate, repo: TravelRepository) -> TravelRequestRead:
    request = TravelRequestRead(id=uuid4(), **payload.model_dump())
    repo.save_travel_request(request)
    repo.write_audit_log(
        action="travel_request.create",
        entity_type="travel_request",
        entity_id=str(request.id),
        metadata={"passport": request.passport_country, "budget_max": request.budget_max},
    )
    return request


def get_travel_request(request_id: UUID, repo: TravelRepository) -> TravelRequestRead:
    request = repo.get_travel_request(request_id)
    if not request:
        raise NotFoundError("Travel request not found.")
    return request


def run_recommendations(request_id: UUID, repo: TravelRepository) -> RecommendationResponse:
    request = repo.get_travel_request(request_id)
    if not request:
        raise NotFoundError("Travel request not found.")

    response = run_recommendation_graph(request, repo)
    repo.save_recommendation_response(response)
    repo.write_audit_log(
        action="recommendation.run",
        entity_type="travel_request",
        entity_id=str(request_id),
        metadata={"packages": len(response.packages), "data_origin": response.data_origin},
    )
    return response


def get_recommendations(request_id: UUID, repo: TravelRepository) -> RecommendationResponse:
    response = repo.get_recommendation_response(request_id)
    if not response:
        raise NotFoundError("Recommendations not found. Run them first.")
    return response


def refine_recommendations(
    recommendation_id: UUID, payload: RefineRequest, repo: TravelRepository
) -> RecommendationResponse:
    """Re-run the pipeline with adjusted priorities (blueprint §5 Step 6 tradeoffs)."""
    package = repo.get_recommendation_package(recommendation_id)
    if not package:
        raise NotFoundError("Recommendation not found.")

    request = repo.get_travel_request(package.request_id)
    if not request:
        raise NotFoundError("Originating travel request not found.")

    # Apply explicit nudges + accepted-tradeoff bumps onto a copy of the weights.
    weights = dict(request.priority_weights)
    for key, delta in payload.priority_adjustments.items():
        weights[key] = max(0.0, weights.get(key, 0.05) + delta)
    if any(a.accepted for a in payload.answers):
        # Accepting tradeoffs signals a tilt toward security + hotel comfort.
        weights["security"] = max(0.0, weights.get("security", 0.1) + 0.05)
        weights["hotel_availability"] = max(0.0, weights.get("hotel_availability", 0.05) + 0.03)

    adjusted = request.model_copy(update={"priority_weights": weights})
    response = run_recommendation_graph(adjusted, repo)
    response.generated_at = datetime.now(UTC).isoformat()
    repo.save_recommendation_response(response)
    repo.write_audit_log(
        action="recommendation.refine",
        entity_type="recommendation",
        entity_id=str(recommendation_id),
        metadata={"adjustments": payload.priority_adjustments},
    )
    return response
