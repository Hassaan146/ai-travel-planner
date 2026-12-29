"""Tests for the LangGraph recommendation pipeline.

Runs fully offline: no Supabase, Tavily, Resend, or Anthropic keys are required.
The NullLLMClient and NullResearchGateway kick in automatically when keys are absent.
"""

from __future__ import annotations

from uuid import uuid4

import pytest

from app.models.travel import BudgetFlexibility, DestinationCandidate, TravelRequestRead
from app.repositories.memory_repository import InMemoryRepository
from app.agents.recommendation_graph import run_recommendation_graph


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def repo() -> InMemoryRepository:
    return InMemoryRepository()


@pytest.fixture
def sample_request() -> TravelRequestRead:
    return TravelRequestRead(
        id=uuid4(),
        email="traveller@example.com",
        passport_country="Pakistan",
        budget_min=1000,
        budget_max=2000,
        budget_flexibility=BudgetFlexibility.plus_10,
        local_currency="PKR",
        preferred_continents=["Asia"],
        interests=["religious", "historic", "cold_areas"],
        priority_weights={"security": 0.25, "budget_fit": 0.2, "visa_ease": 0.15},
        travel_month="September",
    )


@pytest.fixture
def minimal_request() -> TravelRequestRead:
    """Minimal request — no continents, no interests, no priority_weights."""
    return TravelRequestRead(
        id=uuid4(),
        passport_country="Pakistan",
        budget_min=500,
        budget_max=3000,
        budget_flexibility=BudgetFlexibility.flexible,
        local_currency="USD",
        preferred_continents=[],
        interests=[],
        priority_weights={},
    )


# ---------------------------------------------------------------------------
# Basic return-value tests
# ---------------------------------------------------------------------------


def test_returns_at_least_one_package(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    assert len(response.packages) >= 1, "Expected at least one recommendation package"


def test_packages_sorted_by_total_score_descending(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    scores = [p.total_score for p in response.packages]
    assert scores == sorted(scores, reverse=True), "Packages must be sorted by total_score descending"


def test_at_most_six_packages(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    assert len(response.packages) <= 6


def test_response_has_generated_at(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    assert response.generated_at is not None
    assert len(response.generated_at) > 0


def test_warnings_list_present(sample_request, repo):
    """warnings is always a list (may be empty)."""
    response = run_recommendation_graph(sample_request, repo)
    assert isinstance(response.warnings, list)


# ---------------------------------------------------------------------------
# Field-completeness tests
# ---------------------------------------------------------------------------


def test_every_package_has_required_fields(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    for pkg in response.packages:
        assert pkg.destination_id, "destination_id must be set"
        assert pkg.destination_name, "destination_name must be set"
        assert pkg.country, "country must be set"
        assert pkg.continent, "continent must be set"
        assert pkg.package_type, "package_type must be set"
        assert pkg.estimated_budget_min >= 0
        assert pkg.estimated_budget_max > 0
        assert pkg.local_currency
        assert isinstance(pkg.cost_breakdown_usd, dict)
        assert isinstance(pkg.cost_breakdown_local, dict)
        assert isinstance(pkg.best_months, list)
        assert pkg.why_it_matches
        assert pkg.main_tradeoff
        assert pkg.confidence_level in ("high", "medium", "low")
        assert isinstance(pkg.sources, list)
        assert len(pkg.sources) >= 1, "Each package must have at least the seed source"
        assert pkg.visa_feasibility in ("easy", "medium", "hard", "uncertain")
        assert isinstance(pkg.visa_notes, str)
        assert pkg.data_origin in ("seed", "live", "mixed")
        assert pkg.source_count >= 0
        assert isinstance(pkg.freshness, str) and len(pkg.freshness) > 0
        assert isinstance(pkg.requires_budget_stretch, bool)
        assert isinstance(pkg.budget_overage_pct, int) and pkg.budget_overage_pct >= 0
        assert isinstance(pkg.ai_generated, bool)


def test_score_breakdown_all_fields_in_range(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    for pkg in response.packages:
        bd = pkg.score_breakdown
        for field_name, value in bd.model_dump().items():
            assert 0 <= value <= 100, (
                f"{pkg.destination_name}: score_breakdown.{field_name} = {value} out of [0, 100]"
            )


def test_total_score_in_range(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    for pkg in response.packages:
        assert 0 <= pkg.total_score <= 100, (
            f"{pkg.destination_name}: total_score {pkg.total_score} out of [0, 100]"
        )


# ---------------------------------------------------------------------------
# Offline / key-absence tests
# ---------------------------------------------------------------------------


def test_data_origin_seed_with_no_keys(sample_request, repo):
    """With no Tavily key the gateway returns nothing; data_origin must be 'seed'."""
    response = run_recommendation_graph(sample_request, repo)
    # If Tavily key absent all packages are seed-only.
    from app.core.config import settings
    if not settings.tavily_api_key:
        assert response.data_origin == "seed"
        for pkg in response.packages:
            assert pkg.data_origin == "seed"


def test_ai_generated_false_with_no_llm_key(sample_request, repo):
    """With no LLM key ai_generated must be False on all packages."""
    from app.core.config import settings
    if not settings.llm_api_key:
        response = run_recommendation_graph(sample_request, repo)
        for pkg in response.packages:
            assert pkg.ai_generated is False, (
                f"{pkg.destination_name}.ai_generated should be False when no LLM key"
            )


# ---------------------------------------------------------------------------
# Fallback / degradation tests
# ---------------------------------------------------------------------------


def test_minimal_request_still_returns_packages(minimal_request, repo):
    """No continents / no interests / no weights should not crash; defaults kick in."""
    response = run_recommendation_graph(minimal_request, repo)
    assert len(response.packages) >= 1


def test_default_weights_warning_emitted(minimal_request, repo):
    """When no priority_weights given a warning about defaults should be emitted."""
    response = run_recommendation_graph(minimal_request, repo)
    weight_warnings = [w for w in response.warnings if "priority_weights" in w.lower() or "defaults" in w.lower()]
    assert weight_warnings, f"Expected a warning about default weights; got: {response.warnings}"


def test_tradeoff_questions_returned(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    assert isinstance(response.tradeoff_questions, list)
    assert len(response.tradeoff_questions) >= 1


def test_tradeoff_questions_have_required_fields(sample_request, repo):
    response = run_recommendation_graph(sample_request, repo)
    for q in response.tradeoff_questions:
        assert q.id
        assert q.question
        assert q.improves
        assert q.cost


# ---------------------------------------------------------------------------
# Continent fallback
# ---------------------------------------------------------------------------


def test_impossible_continent_falls_back(repo):
    """A continent with no destinations triggers a warning and still returns packages."""
    request = TravelRequestRead(
        id=uuid4(),
        passport_country="Pakistan",
        budget_min=500,
        budget_max=99999,
        budget_flexibility=BudgetFlexibility.flexible,
        local_currency="USD",
        preferred_continents=["Atlantis"],  # will match nothing
        interests=[],
        priority_weights={},
    )
    response = run_recommendation_graph(request, repo)
    assert len(response.packages) >= 1
    fallback_warnings = [w for w in response.warnings if "fallback" in w.lower() or "catalogue" in w.lower()]
    assert fallback_warnings, f"Expected a fallback warning; got: {response.warnings}"


# ---------------------------------------------------------------------------
# DestinationCandidate model (blueprint §11)
# ---------------------------------------------------------------------------


def test_destination_candidate_validates_first_seed_entry():
    """DestinationCandidate.model_validate round-trips the first destinations.json entry."""
    import json
    import pathlib

    destinations_path = pathlib.Path(__file__).parent.parent / "app" / "data" / "destinations.json"
    destinations = json.loads(destinations_path.read_text(encoding="utf-8"))
    assert destinations, "destinations.json must not be empty"

    first = destinations[0]
    candidate = DestinationCandidate.model_validate(first)
    dumped = candidate.model_dump()

    # Round-trip: all fields in the model must survive serialisation.
    assert dumped["id"] == first["id"]
    assert dumped["country"] == first["country"]
    assert isinstance(dumped["tags"], list)
    assert isinstance(dumped["best_months"], list)
    assert isinstance(dumped["estimated_budget_min"], int)
    assert isinstance(dumped["baseline_safety_score"], int)
