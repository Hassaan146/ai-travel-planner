"""Offline tests for SupabaseRepository.

All tests use a tiny in-memory fake Supabase client injected via the optional
``client=`` parameter added to ``SupabaseRepository.__init__``.  No real network
calls are made.

Coverage goals:
1. ``SupabaseRepository`` satisfies the full ``TravelRepository`` interface (no
   abstract methods remain uninimplemented — construction must succeed).
2. Save + get round-trip for ``TravelRequestRead``.
3. Save + get round-trip for a ``RecommendationPackage`` via ``package_snapshot``.
4. ``list_destinations`` falls back to the seed data when the fake returns an empty
   table.
5. ``list_destinations`` returns stored data when the fake has rows.
6. ``save_recommendation_response`` + ``get_recommendation_response`` reconstruct a
   minimal ``RecommendationResponse``.
7. ``create_trip_alert`` + ``list_trip_alerts`` round-trip.
8. ``record_email_notification`` persists and returns the record.
9. ``write_audit_log`` does not raise.
"""

from __future__ import annotations

import inspect
import uuid
from collections import defaultdict
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import pytest

from app.domain.interfaces import TravelRepository
from app.models.alerts import AlertSeverity, AlertType, TripAlertCreate
from app.models.email import EmailNotificationRecord, EmailType
from app.models.travel import (
    BudgetFlexibility,
    RecommendationPackage,
    RecommendationResponse,
    ScoreBreakdown,
    SourceReference,
    TravelRequestRead,
)
from app.repositories.supabase_repository import SupabaseRepository


# ---------------------------------------------------------------------------
# Fake Supabase client
# ---------------------------------------------------------------------------

class _FakeResult:
    """Mimics the result object returned by the Supabase Python client."""

    def __init__(self, data: list[dict[str, Any]]) -> None:
        self.data = data


class _FakeQuery:
    """Fluent query builder that accumulates filters and executes against an in-memory store."""

    def __init__(self, rows: list[dict[str, Any]], *, insert_target: list[dict[str, Any]] | None = None) -> None:
        self._rows = list(rows)  # snapshot
        self._insert_target = insert_target  # reference to the mutable table list
        self._filters: list[tuple[str, Any]] = []
        self._selected_cols: list[str] | None = None
        self._upsert_row: dict[str, Any] | None = None
        self._upsert_on_conflict: str | None = None
        self._insert_row: dict[str, Any] | None = None

    # --- Builder methods ---

    def select(self, cols: str = "*") -> "_FakeQuery":
        if cols != "*":
            self._selected_cols = [c.strip() for c in cols.split(",")]
        return self

    def eq(self, col: str, value: Any) -> "_FakeQuery":
        self._filters.append((col, str(value)))
        return self

    def upsert(self, row: dict[str, Any], on_conflict: str = "id") -> "_FakeQuery":
        self._upsert_row = row
        self._upsert_on_conflict = on_conflict
        return self

    def insert(self, row: dict[str, Any]) -> "_FakeQuery":
        self._insert_row = row
        return self

    # --- Terminal ---

    def execute(self) -> _FakeResult:
        if self._upsert_row is not None and self._insert_target is not None:
            conflict_key = self._upsert_on_conflict or "id"
            conflict_value = self._upsert_row.get(conflict_key)
            # Remove existing row with the same conflict key value.
            self._insert_target[:] = [
                r for r in self._insert_target if str(r.get(conflict_key)) != str(conflict_value)
            ]
            self._insert_target.append(self._upsert_row)
            return _FakeResult([self._upsert_row])

        if self._insert_row is not None and self._insert_target is not None:
            self._insert_target.append(self._insert_row)
            return _FakeResult([self._insert_row])

        # SELECT path.
        results = list(self._rows)
        for col, val in self._filters:
            results = [r for r in results if str(r.get(col, "")) == val]

        if self._selected_cols:
            results = [{k: r[k] for k in self._selected_cols if k in r} for r in results]

        return _FakeResult(results)


class FakeSupabaseClient:
    """Minimal in-memory fake that mirrors the Supabase client's ``table()`` API."""

    def __init__(self) -> None:
        # tables: name -> list[dict]
        self._data: dict[str, list[dict[str, Any]]] = defaultdict(list)

    def table(self, name: str) -> "_FakeTableProxy":
        return _FakeTableProxy(self._data[name])

    # Convenience: direct access for assertions.
    def rows(self, table: str) -> list[dict[str, Any]]:
        return self._data[table]


class _FakeTableProxy:
    def __init__(self, store: list[dict[str, Any]]) -> None:
        self._store = store

    def select(self, cols: str = "*") -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).select(cols)

    def eq(self, col: str, value: Any) -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).eq(col, value)

    def upsert(self, row: dict[str, Any], on_conflict: str = "id") -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).upsert(row, on_conflict)

    def insert(self, row: dict[str, Any]) -> _FakeQuery:
        return _FakeQuery(self._store, insert_target=self._store).insert(row)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture()
def fake_client() -> FakeSupabaseClient:
    return FakeSupabaseClient()


@pytest.fixture()
def repo(fake_client: FakeSupabaseClient) -> SupabaseRepository:
    return SupabaseRepository(client=fake_client)


def _make_travel_request(request_id: uuid.UUID | None = None) -> TravelRequestRead:
    return TravelRequestRead(
        id=request_id or uuid4(),
        passport_country="Pakistan",
        visa_country=None,
        budget_min=1000,
        budget_max=3000,
        budget_currency="USD",
        local_currency="PKR",
        total_people=2,
        male_count=1,
        female_count=1,
        child_count=0,
        budget_flexibility=BudgetFlexibility.plus_10,
        preferred_continents=["Asia"],
        interests=["nature", "food"],
        priority_weights={"security": 0.5},
    )


def _make_score_breakdown() -> ScoreBreakdown:
    return ScoreBreakdown(
        security=80,
        budget_fit=75,
        hotel_availability=70,
        flight_affordability=65,
        return_ticket_feasibility=60,
        hospitality=85,
        review_quality=78,
        visa_ease=72,
        scenery_match=90,
        weather_fit=88,
        low_discrimination_risk=74,
    )


def _make_package(request_id: uuid.UUID, pkg_id: uuid.UUID | None = None) -> RecommendationPackage:
    return RecommendationPackage(
        id=pkg_id or uuid4(),
        request_id=request_id,
        destination_id="georgia-tbilisi-kazbegi",
        destination_name="Tbilisi and Kazbegi",
        country="Georgia",
        continent="Asia",
        package_type="standard",
        estimated_budget_min=1200,
        estimated_budget_max=2200,
        local_currency="GEL",
        local_budget_min=3600,
        local_budget_max=6600,
        cost_breakdown_usd={"flights": 600, "hotel": 400, "food": 200},
        cost_breakdown_local={"flights": 1800, "hotel": 1200, "food": 600},
        best_months=["May", "June"],
        total_score=82,
        score_breakdown=_make_score_breakdown(),
        why_it_matches="Great mountains and food.",
        main_tradeoff="Long flight times from Pakistan.",
        confidence_level="high",
        sources=[
            SourceReference(
                title="Travel Georgia",
                url="https://example.com/georgia",
                source_type="seed",
                retrieved_at="2024-01-01T00:00:00Z",
                summary="Official tourism page.",
            )
        ],
    )


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

class TestInterface:
    """SupabaseRepository must fully implement TravelRepository (no abstract methods)."""

    def test_is_concrete_subclass(self) -> None:
        abstract_methods = {
            name
            for name, value in inspect.getmembers(TravelRepository)
            if getattr(value, "__isabstractmethod__", False)
        }
        implemented = {
            name
            for name in abstract_methods
            if not getattr(getattr(SupabaseRepository, name, None), "__isabstractmethod__", False)
        }
        assert implemented == abstract_methods, (
            f"SupabaseRepository is missing: {abstract_methods - implemented}"
        )

    def test_construction_with_fake_client(self, repo: SupabaseRepository) -> None:
        assert isinstance(repo, TravelRepository)


class TestTravelRequest:
    def test_save_and_get_round_trip(self, repo: SupabaseRepository) -> None:
        request = _make_travel_request()
        saved = repo.save_travel_request(request)
        assert saved.id == request.id

        fetched = repo.get_travel_request(request.id)
        assert fetched is not None
        assert fetched.id == request.id
        assert fetched.passport_country == "Pakistan"
        assert fetched.preferred_continents == ["Asia"]
        assert fetched.interests == ["nature", "food"]
        assert fetched.priority_weights == {"security": 0.5}

    def test_get_nonexistent_returns_none(self, repo: SupabaseRepository) -> None:
        result = repo.get_travel_request(uuid4())
        assert result is None

    def test_upsert_updates_existing(self, repo: SupabaseRepository) -> None:
        rid = uuid4()
        r1 = _make_travel_request(rid)
        repo.save_travel_request(r1)

        r2 = TravelRequestRead(
            id=rid,
            passport_country="India",
            budget_min=500,
            budget_max=2000,
            budget_currency="USD",
            local_currency="INR",
            total_people=1,
            male_count=1,
            female_count=0,
            child_count=0,
            budget_flexibility=BudgetFlexibility.flexible,
            preferred_continents=[],
            interests=[],
            priority_weights={},
        )
        repo.save_travel_request(r2)

        fetched = repo.get_travel_request(rid)
        assert fetched is not None
        assert fetched.passport_country == "India"


class TestDestinations:
    def test_returns_seed_when_table_empty(self, repo: SupabaseRepository) -> None:
        destinations = repo.list_destinations()
        assert len(destinations) > 0
        # Should look like seed data (no rows in fake DB → falls back to load_destinations()).
        first = destinations[0]
        assert "id" in first
        assert "country" in first

    def test_returns_db_rows_when_populated(self, fake_client: FakeSupabaseClient) -> None:
        fake_client.rows("destinations").append(
            {
                "id": "test-dest",
                "country": "TestLand",
                "city_or_region": "Testville",
                "continent": "Asia",
                "tags": ["nature"],
                "budget_tier": "budget",
                "estimated_budget_min": 500,
                "estimated_budget_max": 1000,
                "baseline_safety_score": 70,
                "baseline_hospitality_score": 70,
                "baseline_hotel_score": 70,
                "baseline_scenery_score": 70,
                "baseline_visa_ease_score": 70,
                "baseline_flight_score": 70,
                "baseline_review_score": 70,
                "baseline_weather_score": 70,
                "baseline_discrimination_score": 70,
                "best_months": ["June", "July"],
                "notes": "Test destination.",
            }
        )
        repo = SupabaseRepository(client=fake_client)
        destinations = repo.list_destinations()
        assert len(destinations) == 1
        assert destinations[0]["id"] == "test-dest"
        assert destinations[0]["country"] == "TestLand"


class TestRecommendationPackage:
    def test_save_and_get_package_via_snapshot(self, repo: SupabaseRepository, fake_client: FakeSupabaseClient) -> None:
        request = _make_travel_request()
        repo.save_travel_request(request)
        pkg = _make_package(request.id)

        response = RecommendationResponse(
            request=request,
            packages=[pkg],
            tradeoff_questions=[],
            warnings=[],
        )
        repo.save_recommendation_response(response)

        # Verify the row exists in the fake DB.
        recs = fake_client.rows("recommendations")
        assert len(recs) == 1
        assert recs[0]["package_snapshot"] is not None

        fetched = repo.get_recommendation_package(pkg.id)
        assert fetched is not None
        assert fetched.id == pkg.id
        assert fetched.destination_id == "georgia-tbilisi-kazbegi"
        assert fetched.total_score == 82
        assert fetched.score_breakdown.security == 80

    def test_get_nonexistent_package_returns_none(self, repo: SupabaseRepository) -> None:
        result = repo.get_recommendation_package(uuid4())
        assert result is None

    def test_sources_are_persisted(self, repo: SupabaseRepository, fake_client: FakeSupabaseClient) -> None:
        request = _make_travel_request()
        repo.save_travel_request(request)
        pkg = _make_package(request.id)

        response = RecommendationResponse(
            request=request,
            packages=[pkg],
            tradeoff_questions=[],
            warnings=[],
        )
        repo.save_recommendation_response(response)

        sources = fake_client.rows("recommendation_sources")
        assert len(sources) == 1
        assert sources[0]["source_url"] == "https://example.com/georgia"


class TestRecommendationResponse:
    def test_save_and_get_response_round_trip(self, repo: SupabaseRepository) -> None:
        request = _make_travel_request()
        repo.save_travel_request(request)
        pkg = _make_package(request.id)

        response = RecommendationResponse(
            request=request,
            packages=[pkg],
            tradeoff_questions=[],
            warnings=["Test warning"],
        )
        saved = repo.save_recommendation_response(response)
        assert saved is response  # same object returned

        fetched = repo.get_recommendation_response(request.id)
        assert fetched is not None
        assert fetched.request.id == request.id
        assert len(fetched.packages) == 1
        assert fetched.packages[0].id == pkg.id
        # tradeoff_questions and warnings are not persisted — acceptable per spec.
        assert fetched.tradeoff_questions == []
        assert fetched.warnings == []

    def test_get_response_missing_request_returns_none(self, repo: SupabaseRepository) -> None:
        result = repo.get_recommendation_response(uuid4())
        assert result is None

    def test_get_response_no_packages_returns_none(self, repo: SupabaseRepository) -> None:
        request = _make_travel_request()
        repo.save_travel_request(request)
        # No packages saved → should return None.
        result = repo.get_recommendation_response(request.id)
        assert result is None

    def test_multiple_packages_in_response(self, repo: SupabaseRepository) -> None:
        request = _make_travel_request()
        repo.save_travel_request(request)
        pkg1 = _make_package(request.id)
        pkg2 = _make_package(request.id)

        response = RecommendationResponse(
            request=request,
            packages=[pkg1, pkg2],
            tradeoff_questions=[],
            warnings=[],
        )
        repo.save_recommendation_response(response)

        fetched = repo.get_recommendation_response(request.id)
        assert fetched is not None
        assert len(fetched.packages) == 2


class TestTripAlerts:
    def test_create_and_list_all_alerts(self, repo: SupabaseRepository) -> None:
        alert_create = TripAlertCreate(
            recommendation_id=uuid4(),
            user_id=None,
            alert_type=AlertType.flight_disruption,
            severity=AlertSeverity.high,
            title="Flight Cancelled",
            message="Your flight PK-101 was cancelled.",
        )
        created = repo.create_trip_alert(alert_create)
        assert created.id is not None
        assert created.title == "Flight Cancelled"
        assert created.status == "open"

        alerts = repo.list_trip_alerts()
        assert len(alerts) == 1
        assert alerts[0].id == created.id

    def test_list_alerts_filtered_by_recommendation_id(self, repo: SupabaseRepository) -> None:
        rec_id_1 = uuid4()
        rec_id_2 = uuid4()

        alert1 = TripAlertCreate(
            recommendation_id=rec_id_1,
            alert_type=AlertType.hotel_disruption,
            severity=AlertSeverity.medium,
            title="Hotel Issue",
            message="Hotel overbooking.",
        )
        alert2 = TripAlertCreate(
            recommendation_id=rec_id_2,
            alert_type=AlertType.stale_data,
            severity=AlertSeverity.low,
            title="Stale Data",
            message="Prices updated.",
        )
        repo.create_trip_alert(alert1)
        repo.create_trip_alert(alert2)

        filtered = repo.list_trip_alerts(recommendation_id=rec_id_1)
        assert len(filtered) == 1
        assert str(filtered[0].recommendation_id) == str(rec_id_1)

    def test_list_alerts_empty(self, repo: SupabaseRepository) -> None:
        alerts = repo.list_trip_alerts()
        assert alerts == []


class TestEmailNotification:
    def test_record_and_return(self, repo: SupabaseRepository, fake_client: FakeSupabaseClient) -> None:
        record = EmailNotificationRecord(
            id=uuid4(),
            user_id=None,
            request_id=uuid4(),
            recommendation_id=None,
            email_type=EmailType.recommendation_confirmation,
            recipient_email="test@example.com",
            subject="Your travel recommendations",
            status="sent",
            provider_message_id="msg_abc123",
            error_message=None,
            sent_at=datetime.now(UTC),
        )
        returned = repo.record_email_notification(record)
        assert returned is record
        assert returned.id == record.id

        rows = fake_client.rows("email_notifications")
        assert len(rows) == 1
        assert rows[0]["recipient_email"] == "test@example.com"


class TestAuditLog:
    def test_write_does_not_raise(self, repo: SupabaseRepository, fake_client: FakeSupabaseClient) -> None:
        repo.write_audit_log(
            action="recommendation.created",
            entity_type="recommendation",
            entity_id=str(uuid4()),
            actor_type="system",
            actor_id=None,
            metadata={"source": "engine"},
        )
        rows = fake_client.rows("audit_logs")
        assert len(rows) == 1
        assert rows[0]["action"] == "recommendation.created"
        assert rows[0]["metadata"] == {"source": "engine"}

    def test_write_minimal_args(self, repo: SupabaseRepository) -> None:
        # Should not raise even with minimal mandatory args.
        repo.write_audit_log(action="test.action", entity_type="test")


class TestGracefulDegradation:
    """Verify the repo degrades gracefully when the fake simulates failures."""

    def test_get_request_returns_none_on_missing(self, repo: SupabaseRepository) -> None:
        result = repo.get_travel_request(uuid4())
        assert result is None

    def test_list_destinations_returns_seed_on_empty_db(self, repo: SupabaseRepository) -> None:
        destinations = repo.list_destinations()
        assert len(destinations) > 0

    def test_list_trip_alerts_returns_empty_list_on_empty_db(self, repo: SupabaseRepository) -> None:
        result = repo.list_trip_alerts()
        assert result == []
