"""Tests for the daily budget and dashboard endpoints."""

from __future__ import annotations

import calendar
from datetime import timedelta


def _add(client, **overrides):
    payload = {
        "title": "Swiggy Food Delivery",
        "amount": 450,
        "category": "Food",
        "type": "expense",
    }
    payload.update(overrides)
    return client.post("/api/transactions", json=payload).json()


class TestDailyBudget:
    def test_empty_state(self, client, user, today):
        response = client.get("/api/budget/daily")
        assert response.status_code == 200
        body = response.json()

        expected_days = calendar.monthrange(today.year, today.month)[1]
        assert body["total_days"] == expected_days
        assert body["day_index"] == today.day
        assert body["monthly_salary"] == 30000.0
        assert body["per_day_budget"] == round(30000 / expected_days, 2)
        assert body["today"]["spent"] == 0.0
        assert body["today"]["remaining"] == body["per_day_budget"]
        assert body["today"]["percent_used"] == 0.0
        assert body["today"]["status"] == "on_track"
        assert body["today_transactions"] == []

    def test_today_spending_is_reflected(self, client, today):
        _add(client, title="Swiggy", amount=450)
        _add(client, title="Coffee", amount=150)
        _add(client, title="Yesterday", amount=999, date=(today - timedelta(days=1)).isoformat() + "T12:00:00")

        body = client.get("/api/budget/daily").json()
        expected_days = calendar.monthrange(today.year, today.month)[1]
        per_day = round(30000 / expected_days, 2)

        assert body["today"]["spent"] == 600.0
        assert body["today"]["expense_count"] == 2
        assert body["today"]["remaining"] == round(per_day - 600, 2)
        assert len(body["today_transactions"]) == 2
        # "Yesterday" belongs to the previous month when today is the 1st.
        yesterday = today - timedelta(days=1)
        expected_monthly = 600.0 + (999.0 if yesterday.month == today.month else 0.0)
        assert body["monthly_spent"] == expected_monthly
        assert body["monthly_remaining"] == round(30000 - expected_monthly, 2)

    def test_income_does_not_consume_the_daily_budget(self, client):
        _add(client, title="Freelance", amount=5000, category="Freelance", type="income")
        body = client.get("/api/budget/daily").json()
        assert body["today"]["spent"] == 0.0

    def test_status_becomes_exceeded(self, client, today):
        expected_days = calendar.monthrange(today.year, today.month)[1]
        per_day = round(30000 / expected_days, 2)
        _add(client, title="Big Ticket", amount=per_day + 500)

        body = client.get("/api/budget/daily").json()
        assert body["today"]["status"] == "exceeded"
        assert body["today"]["remaining"] == -500.0

    def test_status_becomes_caution(self, client, today):
        expected_days = calendar.monthrange(today.year, today.month)[1]
        per_day = round(30000 / expected_days, 2)
        _add(client, title="Mid", amount=round(per_day * 0.75, 2))

        body = client.get("/api/budget/daily").json()
        assert body["today"]["status"] == "caution"

    def test_specific_day_query_parameter(self, client, today):
        yesterday = today - timedelta(days=1)
        _add(client, title="Yesterday", amount=300, date=yesterday.isoformat() + "T12:00:00")

        body = client.get("/api/budget/daily", params={"day": yesterday.isoformat()}).json()
        assert body["today"]["date"] == yesterday.isoformat()
        assert body["today"]["spent"] == 300.0

    def test_salary_of_zero_yields_zero_allowance(self, client):
        client.post("/api/users/salary", json={"monthly_salary": 0})
        body = client.get("/api/budget/daily").json()
        assert body["per_day_budget"] == 0.0
        assert body["today"]["daily_limit"] == 0.0
        assert body["today"]["status"] == "on_track"


class TestDashboardStats:
    def test_dashboard_payload(self, client, user, today):
        _add(client, title="Swiggy", amount=450)
        _add(client, title="Groceries", amount=2120, category="Groceries")
        _add(client, title="Freelance", amount=5000, category="Freelance", type="income")

        body = client.get("/api/stats/dashboard").json()
        expected_days = calendar.monthrange(today.year, today.month)[1]

        assert body["user"]["name"] == "Inti Tarun Sai Kumar"
        assert body["monthly_salary"] == 30000.0
        assert body["days_in_month"] == expected_days
        assert body["per_day_budget"] == round(30000 / expected_days, 2)
        assert body["total_income"] == 5000.0
        assert body["total_expense"] == 2570.0
        assert body["total_balance"] == 2430.0
        assert body["monthly_spent"] == 2570.0
        assert body["remaining_budget"] == round(30000 - 2570, 2)
        assert body["spent_percent"] == round(2570 / 30000 * 100, 2)
        # Both expenses were created today, so today's slice consumes them.
        assert body["today"]["spent"] == 2570.0
        assert body["today"]["expense_count"] == 2
        assert body["today"]["remaining"] == round(body["per_day_budget"] - 2570, 2)
        assert body["transaction_count"] == 3
        assert len(body["recent_transactions"]) == 3

    def test_recent_transactions_are_limited(self, client):
        for index in range(8):
            _add(client, title=f"Item {index}", amount=10 + index)

        body = client.get("/api/stats/dashboard", params={"recent_limit": 3}).json()
        assert len(body["recent_transactions"]) == 3
        assert body["transaction_count"] == 8

    def test_savings_streak_counts_quiet_days(self, client, today):
        # Two days ago exceeded the allowance, so the streak is just yesterday.
        expected_days = calendar.monthrange(today.year, today.month)[1]
        per_day = round(30000 / expected_days, 2)
        _add(
            client,
            title="Big day",
            amount=per_day * 3,
            date=(today - timedelta(days=2)).isoformat() + "T12:00:00",
        )

        body = client.get("/api/stats/dashboard").json()
        assert body["savings_streak_days"] == 1

    def test_savings_streak_is_zero_without_salary(self, client):
        client.post("/api/users/salary", json={"monthly_salary": 0})
        assert client.get("/api/stats/dashboard").json()["savings_streak_days"] == 0
