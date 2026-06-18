"""FastAPI application wiring (composition root).

Assembles the full middleware + error-handling + routing stack. Security posture follows
the uploaded security checklist (CORS allow-list, security headers, rate limiting, generic
error responses, request-id logging). The app boots and serves with zero external keys.
"""

from contextlib import asynccontextmanager

import helpers.date_helper
import helpers.file_helper
import helpers.string_helper
import helpers.validation_helper

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging, get_logger
from app.core.rate_limit import limiter
from app.core.security import RequestContextMiddleware
from app.routers import (
    admin,
    auth,
    billing,
    business,
    email,
    health,
    plans,
    recommendations,
    travel_requests,
    trip_alerts,
    usage,
)

configure_logging()
logger = get_logger("app.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm the repositories (and seed demo accounts) at startup.
    from app.repositories.account_factory import get_account_repository
    from app.repositories.factory import get_repository

    repo = get_repository()
    account_repo = get_account_repository()  # also seeds demo accounts
    logger.info(
        "Startup complete. Persistence=%s Accounts=%s",
        type(repo).__name__, type(account_repo).__name__,
    )
    yield


app = FastAPI(
    title="AI Travel Planner API",
    version="1.0.0",
    description="Passport-aware, budget-aware AI travel recommendation MVP.",
    lifespan=lifespan,
)

# --- Rate limiting (security doc §2) ---
try:  # slowapi is optional; degrade to no-op if unavailable
    from slowapi import _rate_limit_exceeded_handler
    from slowapi.errors import RateLimitExceeded
    from slowapi.middleware import SlowAPIMiddleware

    if getattr(limiter, "enabled", False):
        app.state.limiter = limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        app.add_middleware(SlowAPIMiddleware)
except Exception:  # pragma: no cover
    logger.warning("slowapi unavailable; rate limiting disabled")

# --- Security headers + request id (innermost so headers apply to every response) ---
app.add_middleware(RequestContextMiddleware)

# --- CORS allow-list (outermost; no wildcards in production) ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
)

# --- Error handlers (generic messages out, full context logged) ---
register_exception_handlers(app)

# --- Routes ---
app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(plans.router, prefix="/api/plans", tags=["plans"])
app.include_router(usage.router, prefix="/api/usage", tags=["usage"])
app.include_router(billing.router, prefix="/api/billing", tags=["billing"])
app.include_router(business.router, prefix="/api/business", tags=["business"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])
app.include_router(travel_requests.router, prefix="/api/travel-requests", tags=["travel requests"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(email.router, prefix="/api/email", tags=["email"])
app.include_router(trip_alerts.router, prefix="/api/trip-alerts", tags=["trip alerts"])
