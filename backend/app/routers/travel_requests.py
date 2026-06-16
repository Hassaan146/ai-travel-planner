from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException

from app.models.travel import TravelRequestCreate, TravelRequestRead
from app.services.in_memory_store import travel_requests

router = APIRouter()


@router.post("", response_model=TravelRequestRead)
def create_travel_request(payload: TravelRequestCreate) -> TravelRequestRead:
    request = TravelRequestRead(id=uuid4(), **payload.model_dump())
    travel_requests[request.id] = request
    return request


@router.get("/{request_id}", response_model=TravelRequestRead)
def get_travel_request(request_id: UUID) -> TravelRequestRead:
    request = travel_requests.get(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return request

