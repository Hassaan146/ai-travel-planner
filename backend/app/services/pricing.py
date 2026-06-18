"""Currency conversion and cost-breakdown helpers (High Cohesion: one concern).

MVP-grade static exchange rates. A live FX adapter could replace `exchange_rate` behind
the same signature without touching callers (Protected Variations).
"""

from __future__ import annotations

from typing import Any

_EXCHANGE_RATES = {
    "USD": 1.0,
    "PKR": 278.0,
    "INR": 84.0,
    "AED": 3.67,
    "SAR": 3.75,
    "EUR": 0.92,
    "GBP": 0.78,
    "TRY": 32.0,
    "BDT": 117.0,
}

_COST_SPLIT = {
    "flights": 0.38,
    "hotels": 0.34,
    "local_transport": 0.10,
    "food": 0.10,
    "activities": 0.08,
}


def exchange_rate(currency: str) -> float:
    return _EXCHANGE_RATES.get((currency or "USD").upper(), 1.0)


def cost_breakdown_usd(destination: dict[str, Any]) -> dict[str, int]:
    midpoint = round((destination["estimated_budget_min"] + destination["estimated_budget_max"]) / 2)
    return {key: round(midpoint * share) for key, share in _COST_SPLIT.items()}


def to_local(amount_usd: int | float, rate: float) -> int:
    return round(amount_usd * rate)
