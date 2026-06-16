from datetime import UTC, datetime
from uuid import uuid4

from app.agents.gcf import build_gcf_context
from app.models.travel import (
    RecommendationPackage,
    RecommendationResponse,
    ScoreBreakdown,
    SourceReference,
    TradeoffQuestion,
    TravelRequestRead,
)
from app.services.destination_store import load_destinations
from app.services.research_service import fetch_research_sources


SCORE_FIELD_MAP = {
    "security": "baseline_safety_score",
    "budget_fit": "budget_fit",
    "hotel_availability": "baseline_hotel_score",
    "flight_affordability": "baseline_flight_score",
    "return_ticket_feasibility": "baseline_flight_score",
    "hospitality": "baseline_hospitality_score",
    "review_quality": "baseline_review_score",
    "visa_ease": "baseline_visa_ease_score",
    "scenery_match": "scenery_match",
    "weather_fit": "baseline_weather_score",
    "low_discrimination_risk": "baseline_discrimination_score",
}


def run_recommendation_graph(request: TravelRequestRead) -> RecommendationResponse:
    gcf = build_gcf_context(request)
    candidates = _filter_destinations(request)
    packages = [_score_destination(request, destination) for destination in candidates]
    packages.sort(key=lambda package: package.total_score, reverse=True)
    packages = _label_package_types(packages[:6])

    warnings = []
    if not packages:
        warnings.append("No destination matched all constraints. Try widening continent or budget.")
    if "No preference" not in gcf["continents"] and len(packages) < 3:
        warnings.append("Few destinations matched the selected continents. Results may be narrow.")

    return RecommendationResponse(
        request=request,
        packages=packages,
        tradeoff_questions=_tradeoff_questions(packages),
        warnings=warnings,
    )


def _filter_destinations(request: TravelRequestRead) -> list[dict]:
    destinations = load_destinations()
    selected_continents = {item.lower() for item in request.preferred_continents}
    selected_interests = {item.lower() for item in request.interests}
    budget_cap = _flexed_budget_cap(request.budget_max, request.budget_flexibility.value)

    filtered = []
    for destination in destinations:
        continent_ok = not selected_continents or destination["continent"].lower() in selected_continents
        interest_overlap = selected_interests.intersection({tag.lower() for tag in destination["tags"]})
        budget_ok = destination["estimated_budget_min"] <= budget_cap
        if continent_ok and budget_ok and (interest_overlap or not selected_interests):
            filtered.append(destination)

    return filtered or destinations


def _score_destination(request: TravelRequestRead, destination: dict) -> RecommendationPackage:
    scores = ScoreBreakdown(
        security=destination["baseline_safety_score"],
        budget_fit=_budget_fit_score(request, destination),
        hotel_availability=destination["baseline_hotel_score"],
        flight_affordability=destination["baseline_flight_score"],
        return_ticket_feasibility=destination["baseline_flight_score"],
        hospitality=destination["baseline_hospitality_score"],
        review_quality=destination["baseline_review_score"],
        visa_ease=_passport_adjusted_visa_score(request, destination),
        scenery_match=_interest_match_score(request, destination),
        weather_fit=destination["baseline_weather_score"],
        low_discrimination_risk=destination["baseline_discrimination_score"],
    )
    total = _weighted_total(scores, request.priority_weights)
    confidence = "medium" if request.passport_country else "low"

    sources = [
        SourceReference(
            title="MVP destination seed profile",
            url=f"seed://destinations/{destination['id']}",
            source_type="seed",
            retrieved_at=datetime.now(UTC).isoformat(),
            summary=destination["notes"],
        )
    ]
    sources.extend(fetch_research_sources(destination))
    confidence = "high" if any(source.source_type == "tavily" for source in sources) else confidence

    cost_breakdown_usd = _cost_breakdown(destination)
    exchange_rate = _exchange_rate(request.local_currency)

    return RecommendationPackage(
        request_id=request.id,
        destination_id=destination["id"],
        destination_name=destination["city_or_region"],
        country=destination["country"],
        continent=destination["continent"],
        package_type="Best match",
        estimated_budget_min=destination["estimated_budget_min"],
        estimated_budget_max=destination["estimated_budget_max"],
        local_currency=request.local_currency.upper(),
        local_budget_min=round(destination["estimated_budget_min"] * exchange_rate),
        local_budget_max=round(destination["estimated_budget_max"] * exchange_rate),
        cost_breakdown_usd=cost_breakdown_usd,
        cost_breakdown_local={key: round(value * exchange_rate) for key, value in cost_breakdown_usd.items()},
        best_months=destination["best_months"],
        total_score=total,
        score_breakdown=scores,
        why_it_matches=_why_it_matches(request, destination, scores),
        main_tradeoff=_main_tradeoff(scores),
        confidence_level=confidence,
        sources=sources,
    )


def _label_package_types(packages: list[RecommendationPackage]) -> list[RecommendationPackage]:
    if not packages:
        return packages

    packages[0].package_type = "Best balanced option"
    safest = max(packages, key=lambda p: p.score_breakdown.security)
    cheapest = max(packages, key=lambda p: p.score_breakdown.budget_fit)
    scenic = max(packages, key=lambda p: p.score_breakdown.scenery_match)
    visa = max(packages, key=lambda p: p.score_breakdown.visa_ease)

    safest.package_type = "Safest option"
    cheapest.package_type = "Best budget option"
    scenic.package_type = "Best scenic option"
    visa.package_type = "Best low-friction visa option"
    packages[0].package_type = "Best balanced option"
    return packages


def _budget_fit_score(request: TravelRequestRead, destination: dict) -> int:
    if destination["estimated_budget_max"] <= request.budget_max:
        return 92
    flexed_cap = _flexed_budget_cap(request.budget_max, request.budget_flexibility.value)
    if destination["estimated_budget_min"] <= flexed_cap:
        overage = max(0, destination["estimated_budget_max"] - request.budget_max)
        return max(58, 82 - round(overage / max(request.budget_max, 1) * 100))
    return 42


def _flexed_budget_cap(budget_max: int, flexibility: str) -> int:
    multipliers = {"strict": 1.0, "plus_10": 1.1, "plus_20": 1.2, "flexible": 1.35}
    return round(budget_max * multipliers.get(flexibility, 1.0))


def _passport_adjusted_visa_score(request: TravelRequestRead, destination: dict) -> int:
    score = destination["baseline_visa_ease_score"]
    passport = request.passport_country.lower()
    if passport in {"pakistan", "pakistani"} and destination["country"] in {"Georgia", "Turkey", "Azerbaijan"}:
        score -= 6
    return max(35, min(95, score))


def _interest_match_score(request: TravelRequestRead, destination: dict) -> int:
    interests = {item.lower() for item in request.interests}
    if not interests:
        return destination["baseline_scenery_score"]
    tags = {tag.lower() for tag in destination["tags"]}
    overlap = len(interests.intersection(tags))
    match_bonus = min(18, overlap * 6)
    return min(96, destination["baseline_scenery_score"] + match_bonus - 6)


def _weighted_total(scores: ScoreBreakdown, weights: dict[str, float]) -> int:
    data = scores.model_dump()
    if not weights:
        return round(sum(data.values()) / len(data))

    total_weight = 0.0
    total = 0.0
    for key, score in data.items():
        weight = weights.get(key, 0.05)
        total += score * weight
        total_weight += weight
    return round(total / total_weight)


def _why_it_matches(request: TravelRequestRead, destination: dict, scores: ScoreBreakdown) -> str:
    interests = ", ".join(request.interests[:3]) or "your selected preferences"
    return (
        f"{destination['city_or_region']} matches {interests} with a {scores.scenery_match}% scenery/category fit, "
        f"{scores.budget_fit}% budget fit, and {scores.hotel_availability}% hotel availability. "
        "Review visa and live prices before booking."
    )


def _main_tradeoff(scores: ScoreBreakdown) -> str:
    data = scores.model_dump()
    weakest = min(data, key=data.get)
    labels = {
        "flight_affordability": "Flights may be less affordable than the destination itself.",
        "visa_ease": "Visa or entry requirements need extra verification.",
        "budget_fit": "This option may require a budget stretch.",
        "security": "Security confidence is lower than stronger alternatives.",
        "low_discrimination_risk": "User experience risk needs more review before booking.",
    }
    return labels.get(weakest, f"The weakest score is {weakest.replace('_', ' ')}.")


def _tradeoff_questions(packages: list[RecommendationPackage]) -> list[TradeoffQuestion]:
    if not packages:
        return []
    return [
        TradeoffQuestion(
            id=f"tradeoff-{uuid4()}",
            question="Can you stretch the budget by 10-15% for a safer or more comfortable option?",
            improves="security and hotel availability",
            cost="higher estimated trip spend",
        ),
        TradeoffQuestion(
            id=f"tradeoff-{uuid4()}",
            question="Would you accept a longer flight if the destination better matches your interests?",
            improves="scenery, culture, and category fit",
            cost="more travel time",
        ),
        TradeoffQuestion(
            id=f"tradeoff-{uuid4()}",
            question="Should visa ease outrank scenery if two options are close?",
            improves="execution certainty",
            cost="possibly less dramatic destination experience",
        ),
    ]


def _exchange_rate(currency: str) -> float:
    rates = {
        "USD": 1,
        "PKR": 278,
        "INR": 84,
        "AED": 3.67,
        "SAR": 3.75,
        "EUR": 0.92,
        "GBP": 0.78,
    }
    return rates.get(currency.upper(), 1)


def _cost_breakdown(destination: dict) -> dict[str, int]:
    total = round((destination["estimated_budget_min"] + destination["estimated_budget_max"]) / 2)
    return {
        "flights": round(total * 0.38),
        "hotels": round(total * 0.34),
        "local_transport": round(total * 0.10),
        "food": round(total * 0.10),
        "activities": round(total * 0.08),
    }
