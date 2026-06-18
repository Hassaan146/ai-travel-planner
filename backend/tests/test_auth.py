"""Auth endpoint tests (SAAS_SPEC §2).

Covers: register, login, /me — all with fresh users so these tests are
fully independent of the seeded demo accounts.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def tc():
    return TestClient(app)


# ---- helpers ----

def _register(tc: TestClient, email: str, password: str = "Test1234!", name: str = "Test User") -> dict:
    res = tc.post("/api/auth/register", json={"email": email, "password": password, "full_name": name})
    assert res.status_code == 200, res.text
    return res.json()


def _login(tc: TestClient, email: str, password: str = "Test1234!") -> dict:
    res = tc.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()


# ---- tests ----

def test_register_returns_token_and_user(tc):
    data = _register(tc, "reg_test_1@example.com")
    assert "token" in data
    assert data["user"]["email"] == "reg_test_1@example.com"
    assert data["user"]["plan"] == "free"
    assert data["user"]["role"] == "user"


def test_register_duplicate_email_rejected(tc):
    _register(tc, "dup@example.com")
    res = tc.post("/api/auth/register", json={"email": "dup@example.com", "password": "Test1234!", "full_name": "Dup"})
    assert res.status_code in (400, 409, 422)


def test_login_with_valid_credentials(tc):
    _register(tc, "login_ok@example.com")
    data = _login(tc, "login_ok@example.com")
    assert "token" in data
    assert data["user"]["email"] == "login_ok@example.com"


def test_login_wrong_password_rejected(tc):
    _register(tc, "login_bad@example.com")
    res = tc.post("/api/auth/login", json={"email": "login_bad@example.com", "password": "WrongPass!"})
    assert res.status_code in (400, 401)


def test_login_unknown_email_rejected(tc):
    res = tc.post("/api/auth/login", json={"email": "nobody@example.com", "password": "Test1234!"})
    assert res.status_code in (400, 401)


def test_me_returns_user_with_valid_token(tc):
    data = _register(tc, "me_test@example.com")
    token = data["token"]
    res = tc.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["email"] == "me_test@example.com"


def test_me_rejected_without_token(tc):
    res = tc.get("/api/auth/me")
    assert res.status_code == 401


def test_me_rejected_with_garbage_token(tc):
    res = tc.get("/api/auth/me", headers={"Authorization": "Bearer not.a.real.token"})
    assert res.status_code == 401


def test_register_short_password_rejected(tc):
    res = tc.post("/api/auth/register", json={"email": "short@example.com", "password": "abc", "full_name": "Short"})
    assert res.status_code == 422


def test_demo_free_login(tc):
    """Seeded demo accounts should be accessible."""
    data = _login(tc, "free@demo.com", "Demo1234!")
    assert data["user"]["plan"] == "free"


def test_demo_pro_login(tc):
    data = _login(tc, "pro@demo.com", "Demo1234!")
    assert data["user"]["plan"] == "pro"


def test_demo_admin_login(tc):
    data = _login(tc, "admin@demo.com", "Demo1234!")
    assert data["user"]["role"] == "admin"
