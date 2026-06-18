from fastapi import APIRouter, Depends

from app.dependencies import get_repo
from app.domain.interfaces import TravelRepository
from app.models.alerts import TripAlertCheckRequest, TripAlertCheckResponse
from app.services.alert_service import check_trip

router = APIRouter()


@router.post("/check", response_model=TripAlertCheckResponse)
async def check_trip_alerts(
    payload: TripAlertCheckRequest, repo: TravelRepository = Depends(get_repo)
) -> TripAlertCheckResponse:
    """Manually/mock-trigger a disruption check (blueprint §14). Creates an alert and,
    when `notify_email` is provided, sends + records a disruption email."""
    return await check_trip(payload, repo)
