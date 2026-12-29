from uuid import UUID

from app.models.travel import RecommendationResponse, TravelRequestRead


travel_requests: dict[UUID, TravelRequestRead] = {}
recommendations: dict[UUID, RecommendationResponse] = {}

