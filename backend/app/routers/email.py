from fastapi import APIRouter, Depends

from app.dependencies import get_repo
from app.domain.interfaces import TravelRepository
from app.models.email import EmailRequest, EmailResponse
from app.services.email_service import dispatch_email

router = APIRouter()


def _context_from_recommendation(payload: EmailRequest, repo: TravelRepository) -> dict:
    """Build template context from a saved package when one is referenced."""
    if not payload.recommendation_id:
        return {}
    package = repo.get_recommendation_package(payload.recommendation_id)
    if not package:
        return {}
    return {
        "destination_name": package.destination_name,
        "package_type": package.package_type,
        "estimated_budget": f"${package.estimated_budget_min:,} to ${package.estimated_budget_max:,}",
        "main_strength": package.why_it_matches,
        "main_tradeoff": package.main_tradeoff,
    }


@router.post("/send-confirmation", response_model=EmailResponse)
async def send_confirmation(
    payload: EmailRequest, repo: TravelRepository = Depends(get_repo)
) -> EmailResponse:
    context = _context_from_recommendation(payload, repo)
    return await dispatch_email(payload, repo, context=context)


@router.post("/send", response_model=EmailResponse)
async def send_email_generic(
    payload: EmailRequest, repo: TravelRepository = Depends(get_repo)
) -> EmailResponse:
    """Generic sender for reminders/alerts (template chosen by `email_type`)."""
    context = _context_from_recommendation(payload, repo)
    return await dispatch_email(payload, repo, context=context)
