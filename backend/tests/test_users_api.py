"""Tests for the user, salary and settings endpoints."""

from __future__ import annotations

import calendar


def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "sqlite"
    assert body["timezone"] == "Asia/Kolkata"


def test_get_current_user(client, user):
    response = client.get("/api/users/me")
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == user.id
    assert body["name"] == "Inti Tarun Sai Kumar"
    assert body["email"] == "tarun.sai@example.com"
    assert body["monthly_salary"] == 30000.0
    assert body["first_name"] == "Inti"
    assert body["initials"] == "IK"


def test_update_profile(client):
    response = client.put(
        "/api/users/me", json={"name": "Tarun Sai", "email": "hello@spentra.app"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Tarun Sai"
    assert body["email"] == "hello@spentra.app"
    assert body["first_name"] == "Tarun"


def test_update_profile_rejects_duplicate_email(client):
    client.post(
        "/api/users",
        json={"name": "Second User", "email": "second@spentra.app", "monthly_salary": 1000},
    )
    response = client.put("/api/users/me", json={"email": "second@spentra.app"})
    assert response.status_code == 409


def test_create_user(client):
    response = client.post(
        "/api/users",
        json={"name": "Ravi Kumar", "email": "ravi@spentra.app", "monthly_salary": 45000},
    )
    assert response.status_code == 201
    assert response.json()["monthly_salary"] == 45000.0


def test_salary_update_recalculates_daily_budget(client, today):
    response = client.post("/api/users/salary", json={"monthly_salary": 31000})
    assert response.status_code == 200
    body = response.json()

    expected_days = calendar.monthrange(today.year, today.month)[1]
    assert body["user"]["monthly_salary"] == 31000.0
    assert body["budget"]["monthly_salary"] == 31000.0
    assert body["budget"]["total_days"] == expected_days
    assert body["budget"]["per_day_budget"] == round(31000 / expected_days, 2)
    assert "Daily allowance" in body["message"]


def test_salary_update_accepts_zero(client):
    response = client.post("/api/users/salary", json={"monthly_salary": 0})
    assert response.status_code == 200
    assert response.json()["budget"]["per_day_budget"] == 0.0


def test_salary_update_rejects_negative(client):
    response = client.post("/api/users/salary", json={"monthly_salary": -100})
    assert response.status_code == 422


def test_settings_defaults(client):
    response = client.get("/api/users/me/settings")
    assert response.status_code == 200
    body = response.json()
    assert body["morning_alert_enabled"] is True
    assert body["evening_summary_enabled"] is True
    assert body["biometric_lock_enabled"] is True
    assert body["dark_mode_enabled"] is False
    assert body["currency"] == "INR"


def test_toggle_notifications(client):
    response = client.put(
        "/api/users/me/settings",
        json={"morning_alert_enabled": False, "evening_summary_enabled": False},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["morning_alert_enabled"] is False
    assert body["evening_summary_enabled"] is False
    # Untouched values are preserved
    assert body["biometric_lock_enabled"] is True

    # And the change is persisted
    assert client.get("/api/users/me/settings").json()["morning_alert_enabled"] is False


def test_unknown_user_header_returns_404(client):
    response = client.get("/api/users/me", headers={"X-User-Id": "9999"})
    assert response.status_code == 404
