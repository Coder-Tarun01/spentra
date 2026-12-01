"""Unit tests for the pure budget maths."""

from __future__ import annotations

from datetime import date

import pytest

from app.services.budget import (
    STATUS_CAUTION,
    STATUS_EXCEEDED,
    STATUS_ON_TRACK,
    budget_message,
    budget_status,
    build_today_status,
    daily_budget_amount,
    spent_percent,
)


class TestDailyBudgetAmount:
    def test_splits_salary_across_31_days(self):
        assert daily_budget_amount(30000, 31) == pytest.approx(967.74)

    def test_splits_salary_across_30_days(self):
        assert daily_budget_amount(30000, 30) == pytest.approx(1000.0)

    def test_handles_february_leap_year(self):
        assert daily_budget_amount(29000, 29) == pytest.approx(1000.0)

    def test_zero_days_returns_zero(self):
        assert daily_budget_amount(30000, 0) == 0.0

    def test_zero_salary_returns_zero(self):
        assert daily_budget_amount(0, 31) == 0.0


class TestSpentPercent:
    def test_percentage_of_limit(self):
        assert spent_percent(450, 967.74) == pytest.approx(46.5, abs=0.01)

    def test_zero_limit_without_spending(self):
        assert spent_percent(0, 0) == 0.0

    def test_zero_limit_with_spending(self):
        assert spent_percent(100, 0) == 100.0

    def test_over_spending_can_exceed_hundred(self):
        assert spent_percent(1200, 1000) == 120.0


class TestBudgetStatus:
    def test_on_track_when_below_sixty_percent(self):
        assert budget_status(0) == STATUS_ON_TRACK
        assert budget_status(59.99) == STATUS_ON_TRACK

    def test_caution_between_sixty_and_hundred_percent(self):
        assert budget_status(60.01) == STATUS_CAUTION
        assert budget_status(100) == STATUS_CAUTION

    def test_exceeded_above_hundred_percent(self):
        assert budget_status(100.01) == STATUS_EXCEEDED
        assert budget_status(240) == STATUS_EXCEEDED


class TestBudgetMessage:
    def test_message_mentions_remaining_amount_when_on_track(self):
        message = budget_message(STATUS_ON_TRACK, 518, 450, 968, date(2026, 10, 24))
        assert "518" in message
        assert message.endswith(("🎉", "💪", "✨", "🚀", "🎯"))

    def test_message_mentions_over_amount_when_exceeded(self):
        message = budget_message(STATUS_EXCEEDED, -232, 1200, 968, date(2026, 10, 24))
        assert "232" in message

    def test_message_when_no_salary_configured(self):
        message = budget_message(STATUS_ON_TRACK, 0, 0, 0, date(2026, 10, 24))
        assert "salary" in message.lower()

    def test_message_is_stable_for_the_same_day(self):
        first = budget_message(STATUS_ON_TRACK, 100, 10, 200, date(2026, 10, 24))
        second = budget_message(STATUS_ON_TRACK, 100, 10, 200, date(2026, 10, 24))
        assert first == second


class TestBuildTodayStatus:
    def test_payload_matches_ui_expectations(self):
        payload = build_today_status(
            day=date(2026, 10, 24),
            total_days=31,
            days_remaining=8,
            per_day_budget=967.74,
            spent_today=450,
            expense_count=1,
            weekday="Saturday",
        )
        assert payload["daily_limit"] == pytest.approx(967.74)
        assert payload["spent"] == pytest.approx(450.0)
        assert payload["remaining"] == pytest.approx(517.74)
        assert payload["percent_used"] == pytest.approx(46.5, abs=0.01)
        assert payload["status"] == STATUS_ON_TRACK
        assert payload["day_index"] == 24
        assert payload["days_in_month"] == 31
        assert payload["weekday"] == "Saturday"

    def test_negative_remaining_when_over_budget(self):
        payload = build_today_status(
            day=date(2026, 10, 24),
            total_days=31,
            days_remaining=8,
            per_day_budget=968,
            spent_today=1200,
            expense_count=3,
            weekday="Saturday",
        )
        assert payload["remaining"] == pytest.approx(-232.0)
        assert payload["status"] == STATUS_EXCEEDED
