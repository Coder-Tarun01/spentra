"""Composition layer: turns raw analytics into API ready payloads."""

from __future__ import annotations

from sqlalchemy.orm import Session

from ..models import User, UserSettings
from ..utils.time import (
    day_bounds,
    days_in_month_for,
    days_remaining_in_month,
    month_bounds,
    month_name,
    now_local,
    today_local,
    weekday_name,
)
from . import analytics, budget

DEFAULT_CURRENCY = "INR"


def currency_for(user: User) -> str:
    """Currency code stored in the user settings (falls back to INR)."""
    settings: UserSettings | None = user.settings
    return settings.currency if settings and settings.currency else DEFAULT_CURRENCY


def build_today_status(
    db: Session, user: User, day=None
) -> tuple[dict[str, object], float, int]:
    """Build today's budget slice.

    Returns ``(today_payload, per_day_budget, monthly_expense_total)``.
    """
    day = day or today_local()
    total_days = days_in_month_for(day)
    monthly_salary = float(user.monthly_salary or 0)
    per_day = budget.daily_budget_amount(monthly_salary, total_days)

    start_of_day, end_of_day = day_bounds(day)
    spent_today, expense_count = analytics.range_expense(
        db, user.id, start_of_day, end_of_day
    )
    month_start, month_end = month_bounds(day)
    monthly_spent, _ = analytics.range_expense(db, user.id, month_start, month_end)

    payload = budget.build_today_status(
        day=day,
        total_days=total_days,
        days_remaining=days_remaining_in_month(day),
        per_day_budget=per_day,
        spent_today=spent_today,
        expense_count=expense_count,
        weekday=weekday_name(day),
    )
    return payload, per_day, round(monthly_spent, 2)


def build_daily_budget(db: Session, user: User, day=None) -> dict[str, object]:
    """Payload for ``GET /api/budget/daily``."""
    day = day or today_local()
    total_days = days_in_month_for(day)
    monthly_salary = float(user.monthly_salary or 0)
    today_payload, per_day, monthly_spent = build_today_status(db, user, day)

    return {
        "month": day.month,
        "year": day.year,
        "month_name": month_name(day.month),
        "total_days": total_days,
        "day_index": day.day,
        "days_remaining": days_remaining_in_month(day),
        "monthly_salary": round(monthly_salary, 2),
        "per_day_budget": per_day,
        "monthly_spent": monthly_spent,
        "monthly_remaining": round(monthly_salary - monthly_spent, 2),
        "currency": currency_for(user),
        "today": today_payload,
        "today_transactions": analytics.transactions_on_day(db, user.id, day),
    }


def build_dashboard_stats(db: Session, user: User, recent_limit: int = 5) -> dict[str, object]:
    """Payload for ``GET /api/stats/dashboard``."""
    day = today_local()
    total_days = days_in_month_for(day)
    monthly_salary = float(user.monthly_salary or 0)
    per_day = budget.daily_budget_amount(monthly_salary, total_days)

    today_payload, per_day, monthly_spent = build_today_status(db, user, day)
    total_income, total_expense = analytics.sum_by_type(db, user.id)
    month_start, month_end = month_bounds(day)
    monthly_income = analytics.range_income(db, user.id, month_start, month_end)
    streak = analytics.savings_streak_days(db, user.id, per_day, day)

    return {
        "user": user,
        "currency": currency_for(user),
        "month": day.month,
        "year": day.year,
        "month_name": month_name(day.month),
        "days_in_month": total_days,
        "day_index": day.day,
        "per_day_budget": per_day,
        "monthly_salary": round(monthly_salary, 2),
        "total_balance": round(total_income - total_expense, 2),
        "total_income": total_income,
        "total_expense": total_expense,
        "monthly_income": monthly_income,
        "monthly_spent": monthly_spent,
        "remaining_budget": round(monthly_salary - monthly_spent, 2),
        "spent_percent": budget.spent_percent(monthly_spent, monthly_salary),
        "savings_streak_days": streak,
        "transaction_count": analytics.transaction_count(db, user.id),
        "today": today_payload,
        "recent_transactions": analytics.recent_transactions(db, user.id, recent_limit),
    }


def local_now_iso() -> str:
    """Current application time as ISO string (used by the health endpoint)."""
    return now_local().isoformat()
