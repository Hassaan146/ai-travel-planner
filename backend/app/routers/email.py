from fastapi import APIRouter

from app.models.email import EmailRequest, EmailResponse
from app.services.email_service import send_email

router = APIRouter()


@router.post("/send-confirmation", response_model=EmailResponse)
async def send_confirmation(payload: EmailRequest) -> EmailResponse:
    return await send_email(payload)

