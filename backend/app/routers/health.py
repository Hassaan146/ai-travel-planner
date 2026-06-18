from fastapi import APIRouter

from app.core.config import settings

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai-travel-planner-api"}


@router.get("/ready")
def ready() -> dict:
    """Readiness probe + integration status (no secrets leaked, just booleans)."""
    return {
        "status": "ok",
        "env": settings.app_env,
        "integrations": {
            "persistence": "supabase" if settings.supabase_configured else "in-memory",
            "ai_synthesis": bool(settings.llm_api_key),
            "research": bool(settings.tavily_api_key),
            "email": "resend" if settings.resend_api_key else "mock",
        },
    }
