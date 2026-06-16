from uuid import UUID

from fastapi import APIRouter, HTTPException

from app.agents.recommendation_graph import run_recommendation_graph
from app.models.travel import RecommendationResponse
from app.services.in_memory_store import recommendations, travel_requests

router = APIRouter()


@router.post("/run/{request_id}", response_model=RecommendationResponse)
def run_recommendations(request_id: UUID) -> RecommendationResponse:
    request = travel_requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    response = run_recommendation_graph(request)
    recommendations[request_id] = response
    return response


@router.get("/{request_id}", response_model=RecommendationResponse)
def get_recommendations(request_id: UUID) -> RecommendationResponse:
    response = recommendations.get(request_id)
    if not response:
        raise HTTPException(status_code=404, detail="Recommendations not found")
    return response

