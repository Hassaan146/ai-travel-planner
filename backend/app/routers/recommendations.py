from uuid import UUID

from fastapi import APIRouter, Depends, Request

from app.core.auth import get_current_user
from app.core.rate_limit import ai_rate_limit
from app.dependencies import get_account_repo, get_repo
from app.domain.account_interfaces import AccountRepository
from app.domain.interfaces import TravelRepository
from app.models.accounts import User
from app.models.travel import RecommendationResponse, RefineRequest
from app.services import recommendation_service as svc
from app.services.usage_service import enforce_and_consume

router = APIRouter()


@router.post("/run/{request_id}", response_model=RecommendationResponse)
@ai_rate_limit
def run_recommendations(
    request: Request,  # required by the rate limiter
    request_id: UUID,
    user: User = Depends(get_current_user),
    repo: TravelRepository = Depends(get_repo),
    account_repo: AccountRepository = Depends(get_account_repo),
) -> RecommendationResponse:
    enforce_and_consume(user, account_repo)
    return svc.run_recommendations(request_id, repo)


@router.get("/{request_id}", response_model=RecommendationResponse)
def get_recommendations(
    request_id: UUID, repo: TravelRepository = Depends(get_repo)
) -> RecommendationResponse:
    return svc.get_recommendations(request_id, repo)


@router.post("/{recommendation_id}/refine", response_model=RecommendationResponse)
@ai_rate_limit
def refine_recommendations(
    request: Request,  # required by the rate limiter
    recommendation_id: UUID,
    payload: RefineRequest,
    repo: TravelRepository = Depends(get_repo),
) -> RecommendationResponse:
    return svc.refine_recommendations(recommendation_id, payload, repo)
