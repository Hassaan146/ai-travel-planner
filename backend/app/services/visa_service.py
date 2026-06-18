"""Passport-aware visa feasibility (blueprint §9 Node 3).

Resolves a (passport, destination) pair to a feasibility label, a 0-100 visa-ease score,
and a human-readable note. Seeded for common pairs; unknown pairs fall back to the
destination's baseline visa-ease score and an explicit "uncertain" label so the system
never pretends to know more than it does (blueprint §17 confidence policy).
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.models.travel import VisaFeasibility


@lru_cache(maxsize=1)
def _load_rules() -> dict[str, Any]:
    path = Path(__file__).resolve().parents[1] / "data" / "visa_rules.json"
    return json.loads(path.read_text(encoding="utf-8"))


def assess_visa(passport_country: str, destination: dict[str, Any]) -> dict[str, Any]:
    rules = _load_rules()
    feasibility_scores: dict[str, int] = rules["_meta"]["feasibility_scores"]
    passport = (passport_country or "").strip().lower()
    dest_country = destination["country"]
    baseline = destination["baseline_visa_ease_score"]

    entry = rules["rules"].get(passport, {}).get(dest_country)
    if entry:
        feasibility: VisaFeasibility = entry["feasibility"]
        note = entry["note"]
        # Blend the seeded feasibility tier with the destination baseline for a stable score.
        score = round((feasibility_scores[feasibility] + baseline) / 2)
        confident = True
    else:
        feasibility = "uncertain"
        note = (
            "No seeded visa rule for this passport/destination pair. Treat as uncertain and "
            "verify entry requirements with an official source before booking."
        )
        score = baseline
        confident = False

    return {
        "feasibility": feasibility,
        "visa_ease_score": max(35, min(95, score)),
        "note": note,
        "confident": confident,
    }
