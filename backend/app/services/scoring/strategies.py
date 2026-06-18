"""Destination scoring strategies (GoF: Strategy).

Deterministic, weighted scoring (blueprint §5 priority ranking + §9 Node 5). AI is *not*
used for the numbers — only for qualitative synthesis elsewhere — so scores are
reproducible and cheap. New scoring approaches can be added without touching the graph.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from app.models.travel import ScoreBreakdown, TravelRequestRead

_FLEX_MULTIPLIERS = {"strict": 1.0, "plus_10": 1.1, "plus_20": 1.2, "flexible": 1.35}


def flexed_budget_cap(budget_max: int, flexibility: str) -> int:
    return round(budget_max * _FLEX_MULTIPLIERS.get(flexibility, 1.0))


class ScoringStrategy(ABC):
    @abstractmethod
    def score(
        self, request: TravelRequestRead, destination: dict[str, Any], visa_score: int
    ) -> ScoreBreakdown: ...

    @abstractmethod
    def total(self, scores: ScoreBreakdown, weights: dict[str, float]) -> int: ...


class WeightedPriorityStrategy(ScoringStrategy):
    """Weighted blend of baseline scores against the user's priority weights."""

    def score(
        self, request: TravelRequestRead, destination: dict[str, Any], visa_score: int
    ) -> ScoreBreakdown:
        return ScoreBreakdown(
            security=destination["baseline_safety_score"],
            budget_fit=self._budget_fit(request, destination),
            hotel_availability=destination["baseline_hotel_score"],
            flight_affordability=destination["baseline_flight_score"],
            return_ticket_feasibility=destination["baseline_flight_score"],
            hospitality=destination["baseline_hospitality_score"],
            review_quality=destination["baseline_review_score"],
            visa_ease=visa_score,
            scenery_match=self._interest_match(request, destination),
            weather_fit=destination["baseline_weather_score"],
            low_discrimination_risk=destination["baseline_discrimination_score"],
        )

    def total(self, scores: ScoreBreakdown, weights: dict[str, float]) -> int:
        data = scores.model_dump()
        if not weights:
            return round(sum(data.values()) / len(data))
        total = 0.0
        total_weight = 0.0
        for key, value in data.items():
            weight = weights.get(key, 0.05)
            total += value * weight
            total_weight += weight
        return round(total / total_weight) if total_weight else round(sum(data.values()) / len(data))

    # --- helpers (Information Expert) ---

    def _budget_fit(self, request: TravelRequestRead, destination: dict[str, Any]) -> int:
        if destination["estimated_budget_max"] <= request.budget_max:
            return 92
        cap = flexed_budget_cap(request.budget_max, request.budget_flexibility.value)
        if destination["estimated_budget_min"] <= cap:
            overage = max(0, destination["estimated_budget_max"] - request.budget_max)
            return max(58, 82 - round(overage / max(request.budget_max, 1) * 100))
        return 42

    def _interest_match(self, request: TravelRequestRead, destination: dict[str, Any]) -> int:
        interests = {item.lower() for item in request.interests}
        if not interests:
            return destination["baseline_scenery_score"]
        tags = {tag.lower() for tag in destination["tags"]}
        overlap = len(interests.intersection(tags))
        bonus = min(18, overlap * 6)
        return min(96, destination["baseline_scenery_score"] + bonus - 6)


def get_scoring_strategy(name: str = "weighted_priority") -> ScoringStrategy:
    """Factory hook for alternative strategies (GoF: Factory Method)."""
    return WeightedPriorityStrategy()
