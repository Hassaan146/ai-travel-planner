from app.models.travel import TravelRequestRead


def build_gcf_context(request: TravelRequestRead) -> dict:
    """Compact Graph Context Format used between recommendation nodes."""
    return {
        "intent": "find_destination",
        "budget": {
            "min": request.budget_min,
            "max": request.budget_max,
            "flex": request.budget_flexibility.value,
        },
        "passport": request.passport_country.strip(),
        "continents": request.preferred_continents or ["No preference"],
        "interests": request.interests,
        "top_priorities": sorted(
            request.priority_weights,
            key=request.priority_weights.get,
            reverse=True,
        )[:4],
        "confidence_policy": "show_uncertainty",
    }

