"""Plans router (SAAS_SPEC §6).

GET /api/plans  -> list[PlanInfo]   (public — no auth required)
"""

from fastapi import APIRouter

from app.core.config import settings
from app.models.accounts import Plan, PlanInfo

router = APIRouter()

_FEATURES: dict[str, list[str]] = {
    "free": [
        "10 AI recommendation runs per day",
        "Access to all destination filters",
        "Visa feasibility scoring",
        "Basic budget breakdown",
    ],
    "pro": [
        "200 AI recommendation runs per day",
        "Everything in Free",
        "Priority AI synthesis",
        "Sponsored hotel & flight listings",
        "Advanced itinerary refinement",
    ],
}


@router.get("", response_model=list[PlanInfo])
def list_plans() -> list[PlanInfo]:
    """Return Free and Pro plan info — prices and daily limits from config."""
    return [
        PlanInfo(
            plan=Plan(key),
            price_usd=settings.plan_prices_usd[key],
            daily_limit=settings.plan_limits[key],
            features=_FEATURES[key],
        )
        for key in ("free", "pro")
    ]
