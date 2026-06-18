"""Shared pytest fixtures.

The suite runs fully offline: no Supabase, Tavily, Resend, or Anthropic keys. Every
external dependency degrades to its in-memory/mock/null implementation, so the whole
backend is exercised end to end deterministically.
"""

from __future__ import annotations

from uuid import uuid4

import pytest

from app.models.travel import BudgetFlexibility, TravelRequestRead
from app.repositories.memory_repository import InMemoryRepository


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
def client():
    from fastapi.testclient import TestClient

    from app.main import app

    return TestClient(app)
