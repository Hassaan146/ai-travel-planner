from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import email, health, recommendations, travel_requests

app = FastAPI(
    title="AI Travel Planner API",
    version="0.1.0",
    description="Passport-aware, budget-aware AI travel recommendation MVP.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(travel_requests.router, prefix="/api/travel-requests", tags=["travel requests"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(email.router, prefix="/api/email", tags=["email"])

