"""End-to-end API tests through the FastAPI app (TestClient).

Runs fully offline: in-memory persistence, mock email, null AI, no Tavily. Exercises the
whole request → recommend → refine → email → alert flow plus the security surface.
"""

from __future__ import annotations


def _valid_payload() -> dict:
    return {
        "email": "traveller@example.com",
        "passport_country": "Pakistan",
        "budget_min": 1000,
        "budget_max": 2000,
        "budget_flexibility": "plus_10",
        "local_currency": "PKR",
        "preferred_continents": ["Asia"],
        "interests": ["religious", "historic", "cold_areas"],
        "priority_weights": {"security": 0.25, "budget_fit": 0.2, "visa_ease": 0.15},
        "travel_month": "September",
    }


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_ready_reports_fallback_integrations(client):
    res = client.get("/api/ready")
    body = res.json()
    assert body["integrations"]["persistence"] == "in-memory"
    assert body["integrations"]["email"] == "mock"
    assert body["integrations"]["ai_synthesis"] is False


def test_security_headers_present(client):
    res = client.get("/api/health")
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert "X-Request-ID" in res.headers


def test_full_recommendation_flow(client, authed_client):
    # 1. Create request
    created = client.post("/api/travel-requests", json=_valid_payload())
    assert created.status_code == 200, created.text
    request_id = created.json()["id"]

    # 2. Run recommendations (requires auth as of SAAS_SPEC §5)
    run = authed_client.post(f"/api/recommendations/run/{request_id}")
    assert run.status_code == 200, run.text
    body = run.json()
    assert len(body["packages"]) >= 1
    first = body["packages"][0]
    # Contract the frontend depends on:
    for field in ("destination_name", "score_breakdown", "total_score", "confidence_level",
                  "local_currency", "cost_breakdown_usd", "why_it_matches", "visa_feasibility"):
        assert field in first
    # Sorted by total_score desc
    scores = [p["total_score"] for p in body["packages"]]
    assert scores == sorted(scores, reverse=True)
    assert body["data_origin"] == "seed"

    # 3. Fetch stored recommendations
    fetched = client.get(f"/api/recommendations/{request_id}")
    assert fetched.status_code == 200

    # 4. Refine
    rec_id = first["id"]
    refine = client.post(
        f"/api/recommendations/{rec_id}/refine",
        json={"answers": [], "priority_adjustments": {"security": 0.1}},
    )
    assert refine.status_code == 200, refine.text
    assert len(refine.json()["packages"]) >= 1

    # 5. Email confirmation (mock gateway)
    email = client.post(
        "/api/email/send-confirmation",
        json={"recipient_email": "traveller@example.com", "recommendation_id": rec_id},
    )
    assert email.status_code == 200
    assert email.json()["status"] == "mocked"

    # 6. Trip alert check
    alert = client.post(
        "/api/trip-alerts/check",
        json={"recommendation_id": rec_id, "alert_type": "flight_disruption", "severity": "high"},
    )
    assert alert.status_code == 200
    assert len(alert.json()["alerts"]) == 1


def test_validation_rejects_bad_budget(client):
    bad = _valid_payload()
    bad["budget_min"] = 5000
    bad["budget_max"] = 1000
    res = client.post("/api/travel-requests", json=bad)
    assert res.status_code == 422


def test_unknown_request_returns_404(client):
    res = client.get("/api/recommendations/00000000-0000-0000-0000-000000000000")
    assert res.status_code == 404
