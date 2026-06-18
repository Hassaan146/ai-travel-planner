from uuid import UUID

from fastapi import APIRouter, Depends

from app.dependencies import get_repo
from app.domain.interfaces import TravelRepository
from app.models.travel import TravelRequestCreate, TravelRequestRead
from app.services import recommendation_service as svc

router = APIRouter()


@router.post("", response_model=TravelRequestRead)
def create_travel_request(
    payload: TravelRequestCreate, repo: TravelRepository = Depends(get_repo)
) -> TravelRequestRead:
    return svc.create_travel_request(payload, repo)


@router.get("/{request_id}", response_model=TravelRequestRead)
def get_travel_request(
    request_id: UUID, repo: TravelRepository = Depends(get_repo)
) -> TravelRequestRead:
    return svc.get_travel_request(request_id, repo)
