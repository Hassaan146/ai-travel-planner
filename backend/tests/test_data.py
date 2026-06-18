"""Data integrity tests for destinations.json and visa_rules.json.

Asserts:
- Every destination validates against DestinationCandidate.
- All baseline_* scores are within [0, 100].
- Destination ids are unique.
- Every continent group is non-empty (Africa, Asia, Europe, North America,
  Oceania, South America all represented).
- visa_rules.json parses and references only real destination countries.
"""

from __future__ import annotations

import json
import pathlib

import pytest

from app.models.travel import DestinationCandidate

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

DATA_DIR = pathlib.Path(__file__).parent.parent / "app" / "data"
DESTINATIONS_PATH = DATA_DIR / "destinations.json"
VISA_RULES_PATH = DATA_DIR / "visa_rules.json"

BASELINE_FIELDS = [
    "baseline_safety_score",
    "baseline_hospitality_score",
    "baseline_hotel_score",
    "baseline_scenery_score",
    "baseline_visa_ease_score",
    "baseline_flight_score",
    "baseline_review_score",
    "baseline_weather_score",
    "baseline_discrimination_score",
]

EXPECTED_CONTINENTS = {
    "Africa",
    "Asia",
    "Europe",
    "North America",
    "Oceania",
    "South America",
}

VALID_BUDGET_TIERS = {"budget", "budget_mid", "mid", "premium"}

VALID_FEASIBILITIES = {"easy", "medium", "hard", "uncertain"}


@pytest.fixture(scope="module")
def destinations() -> list[dict]:
    raw = DESTINATIONS_PATH.read_text(encoding="utf-8")
    data = json.loads(raw)
    assert isinstance(data, list), "destinations.json must be a JSON array"
    return data


@pytest.fixture(scope="module")
def visa_rules() -> dict:
    raw = VISA_RULES_PATH.read_text(encoding="utf-8")
    data = json.loads(raw)
    assert isinstance(data, dict), "visa_rules.json must be a JSON object"
    return data


# ---------------------------------------------------------------------------
# destinations.json tests
# ---------------------------------------------------------------------------


def test_destinations_not_empty(destinations):
    assert len(destinations) >= 1, "destinations.json must contain at least one entry"


def test_destination_count_at_least_14(destinations):
    assert len(destinations) >= 14, (
        f"Expected at least 14 destinations for a rich demo; got {len(destinations)}"
    )


def test_all_destinations_validate_against_model(destinations):
    for raw in destinations:
        candidate = DestinationCandidate.model_validate(raw)
        assert candidate.id == raw["id"]


def test_all_baseline_scores_in_range(destinations):
    for raw in destinations:
        for field in BASELINE_FIELDS:
            value = raw[field]
            assert 0 <= value <= 100, (
                f"{raw['id']}: {field} = {value} is outside [0, 100]"
            )


def test_ids_are_unique(destinations):
    ids = [d["id"] for d in destinations]
    assert len(ids) == len(set(ids)), "Duplicate destination ids found"


def test_budget_min_less_than_max(destinations):
    for raw in destinations:
        assert raw["estimated_budget_min"] < raw["estimated_budget_max"], (
            f"{raw['id']}: estimated_budget_min must be < estimated_budget_max"
        )


def test_budget_tiers_are_valid(destinations):
    for raw in destinations:
        assert raw["budget_tier"] in VALID_BUDGET_TIERS, (
            f"{raw['id']}: unknown budget_tier '{raw['budget_tier']}'"
        )


def test_tags_are_non_empty_lists(destinations):
    for raw in destinations:
        assert isinstance(raw["tags"], list) and len(raw["tags"]) >= 1, (
            f"{raw['id']}: tags must be a non-empty list"
        )


def test_best_months_are_non_empty_lists(destinations):
    for raw in destinations:
        assert isinstance(raw["best_months"], list) and len(raw["best_months"]) >= 1, (
            f"{raw['id']}: best_months must be a non-empty list"
        )


def test_notes_are_non_empty_strings(destinations):
    for raw in destinations:
        assert isinstance(raw["notes"], str) and len(raw["notes"].strip()) > 0, (
            f"{raw['id']}: notes must be a non-empty string"
        )


def test_all_required_continents_represented(destinations):
    present = {d["continent"] for d in destinations}
    missing = EXPECTED_CONTINENTS - present
    assert not missing, (
        f"Missing continents in destinations.json: {missing}"
    )


def test_each_continent_has_at_least_one_destination(destinations):
    for continent in EXPECTED_CONTINENTS:
        group = [d for d in destinations if d["continent"] == continent]
        assert len(group) >= 1, f"No destinations found for continent: {continent}"


def test_budget_variety_covers_low_range(destinations):
    """At least one destination is reachable on a $1000-2000 budget."""
    affordable = [
        d for d in destinations
        if d["estimated_budget_min"] <= 2000
    ]
    assert len(affordable) >= 1, (
        "No destination with estimated_budget_min <= 2000 — $1k-2k searches would return nothing"
    )


def test_budget_variety_covers_high_range(destinations):
    """At least one destination targets the premium ($5000+) segment."""
    premium = [
        d for d in destinations
        if d["estimated_budget_max"] >= 5000
    ]
    assert len(premium) >= 1, (
        "No destination with estimated_budget_max >= 5000 — premium searches would return nothing"
    )


# ---------------------------------------------------------------------------
# visa_rules.json tests
# ---------------------------------------------------------------------------


def test_visa_rules_parses(visa_rules):
    assert "rules" in visa_rules, "visa_rules.json must have a top-level 'rules' key"
    assert "_meta" in visa_rules, "visa_rules.json must have a top-level '_meta' key"


def test_visa_rules_passport_keys_are_strings(visa_rules):
    for passport in visa_rules["rules"]:
        assert isinstance(passport, str) and len(passport) > 0


def test_visa_rules_destination_keys_match_real_countries(destinations, visa_rules):
    real_countries = {d["country"] for d in destinations}
    for passport, dest_map in visa_rules["rules"].items():
        for country in dest_map:
            assert country in real_countries, (
                f"visa_rules.json references country '{country}' (passport: {passport}) "
                f"which is not in destinations.json"
            )


def test_visa_rules_feasibility_values_are_valid(visa_rules):
    for passport, dest_map in visa_rules["rules"].items():
        for country, rule in dest_map.items():
            assert "feasibility" in rule, (
                f"Missing 'feasibility' key for {passport} -> {country}"
            )
            assert rule["feasibility"] in VALID_FEASIBILITIES, (
                f"Invalid feasibility '{rule['feasibility']}' for {passport} -> {country}"
            )


def test_visa_rules_notes_are_strings(visa_rules):
    for passport, dest_map in visa_rules["rules"].items():
        for country, rule in dest_map.items():
            assert "note" in rule and isinstance(rule["note"], str) and len(rule["note"]) > 0, (
                f"Missing or empty 'note' for {passport} -> {country}"
            )


def test_meta_feasibility_scores_cover_all_levels(visa_rules):
    scores = visa_rules["_meta"]["feasibility_scores"]
    for level in VALID_FEASIBILITIES:
        assert level in scores, f"_meta.feasibility_scores missing key '{level}'"
        assert isinstance(scores[level], (int, float)), (
            f"feasibility_scores['{level}'] must be numeric"
        )
