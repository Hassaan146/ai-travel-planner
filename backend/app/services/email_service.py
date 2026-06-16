import httpx

from app.core.config import settings
from app.models.email import EmailRequest, EmailResponse


async def send_email(payload: EmailRequest) -> EmailResponse:
    subject = payload.subject or "Your AI travel recommendation is ready"
    message = payload.message or "Your recommendation package has been saved. Review sources before booking."

    if not settings.resend_api_key:
        return EmailResponse(
            status="mocked",
            provider_message_id="mock-resend-message",
            error_message=None,
        )

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                json={
                    "from": settings.email_from,
                    "to": [str(payload.recipient_email)],
                    "subject": subject,
                    "text": message,
                },
            )
            response.raise_for_status()
            data = response.json()
            return EmailResponse(status="sent", provider_message_id=data.get("id"))
    except Exception as exc:
        return EmailResponse(status="failed", error_message=str(exc))

