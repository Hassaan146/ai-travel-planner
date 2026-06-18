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


@pytest.fixture
def authed_client():
    """TestClient pre-authenticated as the seeded free demo user."""
    from fastapi.testclient import TestClient

    from app.main import app

    c = TestClient(app)
    # Warm the account repo so demo accounts exist.
    from app.repositories.account_factory import get_account_repository  # noqa: F401
    res = c.post("/api/auth/login", json={"email": "free@demo.com", "password": "Demo1234!"})
    assert res.status_code == 200, f"authed_client login failed: {res.text}"
    token = res.json()["token"]
    c.headers.update({"Authorization": f"Bearer {token}"})
    return c
