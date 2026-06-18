from enum import Enum
from typing import Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, EmailStr, Field, model_validator


class BudgetFlexibility(str, Enum):
    strict = "strict"
    plus_10 = "plus_10"
    plus_20 = "plus_20"
    flexible = "flexible"


class DestinationCandidate(BaseModel):
    """Schema-validated shape of a row from destinations.json (blueprint §11)."""

    id: str
    country: str
    city_or_region: str
    continent: str
    tags: list[str]
    budget_tier: str
    estimated_budget_min: int
    estimated_budget_max: int
    baseline_safety_score: int
    baseline_hospitality_score: int
    baseline_hotel_score: int
    baseline_scenery_score: int
    baseline_visa_ease_score: int
    baseline_flight_score: int
    baseline_review_score: int
    baseline_weather_score: int
    baseline_discrimination_score: int
    best_months: list[str]
    notes: str


class TravelRequestCreate(BaseModel):
    email: EmailStr | None = None
    passport_country: str = Field(min_length=2, max_length=80)
    visa_country: str | None = Field(default=None, max_length=80)
    start_date: str | None = Field(default=None, max_length=20)
    end_date: str | None = Field(default=None, max_length=20)
    total_people: int = Field(default=1, ge=1, le=30)
    male_count: int = Field(default=1, ge=0, le=30)
    female_count: int = Field(default=0, ge=0, le=30)
    child_count: int = Field(default=0, ge=0, le=30)
    budget_min: int = Field(ge=0)
    budget_max: int = Field(gt=0)
    budget_currency: str = Field(default="USD", max_length=8)
    local_currency: str = Field(default="PKR", max_length=8)
    budget_flexibility: BudgetFlexibility = BudgetFlexibility.plus_10
    preferred_continents: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    travel_style: str | None = Field(default=None, max_length=80)
    accommodation_preference: str | None = Field(default=None, max_length=80)
    food_preference: str | None = Field(default=None, max_length=80)
    accessibility_needs: str | None = Field(default=None, max_length=160)
    special_requirements: str | None = Field(default=None, max_length=1000)
    priority_weights: dict[str, float] = Field(default_factory=dict)
    travel_month: str | None = Field(default=None, max_length=20)

    @model_validator(mode="after")
    def validate_budget(self) -> "TravelRequestCreate":
        if self.budget_max < self.budget_min:
            raise ValueError("budget_max must be greater than or equal to budget_min")
        if self.male_count + self.female_count + self.child_count > self.total_people:
            raise ValueError("people category counts cannot exceed total_people")
        return self


class TravelRequestRead(TravelRequestCreate):
    id: UUID


class ScoreBreakdown(BaseModel):
    security: int
    budget_fit: int
    hotel_availability: int
    flight_affordability: int
    return_ticket_feasibility: int
    hospitality: int
    review_quality: int
    visa_ease: int
    scenery_match: int
    weather_fit: int
    low_discrimination_risk: int


class SourceReference(BaseModel):
    title: str
    url: str
    source_type: Literal["seed", "tavily", "manual"] = "seed"
    retrieved_at: str
    summary: str


VisaFeasibility = Literal["easy", "medium", "hard", "uncertain"]
DataOrigin = Literal["seed", "live", "mixed"]


class RecommendationPackage(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    request_id: UUID
    destination_id: str
    destination_name: str
    country: str
    continent: str
    package_type: str
    estimated_budget_min: int
    estimated_budget_max: int
    local_currency: str
    local_budget_min: int
    local_budget_max: int
    cost_breakdown_usd: dict[str, int]
    cost_breakdown_local: dict[str, int]
    best_months: list[str]
    total_score: int
    score_breakdown: ScoreBreakdown
    why_it_matches: str
    main_tradeoff: str
    confidence_level: Literal["high", "medium", "low"]
    sources: list[SourceReference]

    # --- Additive fields (default-valued so the existing frontend keeps working) ---
    visa_feasibility: VisaFeasibility = "uncertain"
    visa_notes: str = ""
    data_origin: DataOrigin = "seed"
    source_count: int = 0
    freshness: str = "Seeded baseline data; verify live prices before booking."
    requires_budget_stretch: bool = False
    budget_overage_pct: int = 0
    ai_generated: bool = False


class TradeoffQuestion(BaseModel):
    id: str
    question: str
    improves: str
    cost: str


class RecommendationResponse(BaseModel):
    request: TravelRequestRead
    packages: list[RecommendationPackage]
    tradeoff_questions: list[TradeoffQuestion]
    warnings: list[str] = Field(default_factory=list)
    data_origin: DataOrigin = "seed"
    generated_at: str | None = None


class TradeoffAnswer(BaseModel):
    question_id: str
    accepted: bool


class RefineRequest(BaseModel):
    """Payload for POST /api/recommendations/{recommendation_id}/refine."""

    answers: list[TradeoffAnswer] = Field(default_factory=list)
    # Optional priority nudges, e.g. {"security": +0.1, "budget_fit": -0.05}.
    priority_adjustments: dict[str, float] = Field(default_factory=dict)
