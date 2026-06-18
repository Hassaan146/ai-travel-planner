"""Email gateway + orchestration (GoF: Adapter; blueprint §14).

`ResendEmailGateway` wraps the Resend HTTP API; `MockEmailGateway` is used when no key is
present so the flow is fully testable offline. `dispatch_email` is the orchestration entry
point: it renders the right template, sends, records an `email_notifications` row, and
returns a client-safe response. Provider failures are stored, never surfaced as stack
traces (blueprint §15 "Failed Email").
"""

from __future__ import annotations

from datetime import UTC, datetime
from functools import lru_cache

import httpx

from app.core.config import settings
from app.core.logging import get_logger
from app.domain.interfaces import EmailGateway, TravelRepository
from app.models.email import EmailNotificationRecord, EmailRequest, EmailResponse
from app.services.email_templates import render_email

logger = get_logger("app.email")


class ResendEmailGateway(EmailGateway):
    async def send(self, *, to: str, subject: str, text: str, html: str | None = None):
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                    json={"from": settings.email_from, "to": [to], "subject": subject, "text": text},
                )
                response.raise_for_status()
                data = response.json()
                return "sent", data.get("id"), None
        except Exception as exc:
            logger.warning("Email send failed (%s)", type(exc).__name__)
            return "failed", None, "Email provider could not deliver the message."


class MockEmailGateway(EmailGateway):
    async def send(self, *, to: str, subject: str, text: str, html: str | None = None):
        logger.info("MOCK email -> %s | %s", to, subject)
        return "mocked", "mock-resend-message", None


@lru_cache(maxsize=1)
def get_email_gateway() -> EmailGateway:
    return ResendEmailGateway() if settings.resend_api_key else MockEmailGateway()


async def dispatch_email(
    payload: EmailRequest,
    repo: TravelRepository,
    *,
    context: dict | None = None,
) -> EmailResponse:
    """Render -> send -> persist -> respond. Single orchestration point for all email."""
    ctx = context or {}
    default_subject, default_text = render_email(payload.email_type, ctx)
    subject = payload.subject or default_subject
    text = payload.message or default_text

    status, provider_id, error = await get_email_gateway().send(
        to=str(payload.recipient_email), subject=subject, text=text
    )

    record = EmailNotificationRecord(
        request_id=payload.request_id,
        recommendation_id=payload.recommendation_id,
        email_type=payload.email_type,
        recipient_email=str(payload.recipient_email),
        subject=subject,
        status=status,
        provider_message_id=provider_id,
        error_message=error,
        sent_at=datetime.now(UTC) if status in {"sent", "mocked"} else None,
    )
    try:
        repo.record_email_notification(record)
        repo.write_audit_log(
            action="email.dispatch",
            entity_type="email_notification",
            entity_id=str(record.id),
            metadata={"type": payload.email_type.value, "status": status},
        )
    except Exception:  # persistence must never break the user-facing send result
        logger.exception("Failed to persist email notification record")

    return EmailResponse(status=status, provider_message_id=provider_id, error_message=error)
