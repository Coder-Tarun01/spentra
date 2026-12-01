"""Pure budget maths: salary splitting, status and motivational messages.

Everything in this module is side-effect free which keeps it trivial to unit
test (see ``tests/test_budget_math.py``).
"""

from __future__ import annotations

from datetime import date

from ..config import get_settings

STATUS_ON_TRACK = "on_track"
STATUS_CAUTION = "caution"
STATUS_EXCEEDED = "exceeded"

#: Cheerful messages shown inside the "Today's Budget Summary" badge when the
#: user still has room left in the daily allowance.  A message is picked with
#: the day of the month so it is stable for a whole day but rotates daily.
ON_TRACK_MESSAGES: tuple[str, ...] = (
    "You're on track! Save ₹{remaining} more today 🎉",
    "Nice control! ₹{remaining} of today's budget is still yours 💪",
    "Looking good — ₹{remaining} left for today. Keep it up ✨",
    "Budget boss mode! ₹{remaining} still available today 🚀",
    "Great pacing. ₹{remaining} remains in today's allowance 🎯",
)

CAUTION_MESSAGES: tuple[str, ...] = (
    "Careful! Only ₹{remaining} left for today ⚠️",
    "Getting close — ₹{remaining} remaining today. Slow down a bit 🙂",
    "₹{remaining} to go today. Maybe skip that extra order? ☕",
)

EXCEEDED_MESSAGES: tuple[str, ...] = (
    "You're ₹{over} over today's limit. Tomorrow is a fresh start 🌱",
    "Daily limit crossed by ₹{over}. Let's reset tomorrow 💪",
    "₹{over} over budget today — small steps tomorrow will fix it 🔁",
)

NO_SALARY_MESSAGE = "Add your monthly salary to unlock your daily budget 💰"


def round_money(value: float) -> float:
    """Round a money value to two decimals."""
    return round(float(value or 0), 2)


def daily_budget_amount(monthly_salary: float, total_days: int) -> float:
    """Split ``monthly_salary`` across ``total_days``.

    This is the core rule of the app::

        per_day_budget = monthly_salary / days_in_current_month

    ``total_days`` is the real number of days of the *current* month (28, 29,
    30 or 31) so the allowance is exact instead of a fixed 30 day average.
    """
    if total_days <= 0:
        return 0.0
    return round_money(float(monthly_salary or 0) / total_days)


def spent_percent(spent: float, limit: float) -> float:
    """Percentage of the limit that has been spent (capped at 3 decimals)."""
    if limit <= 0:
        return 0.0 if spent <= 0 else 100.0
    return round(float(spent) / float(limit) * 100, 2)


def budget_status(percent_used: float) -> str:
    """Map a spend percentage to ``on_track`` / ``caution`` / ``exceeded``."""
    settings = get_settings()
    if percent_used > settings.exceeded_threshold * 100:
        return STATUS_EXCEEDED
    if percent_used > settings.caution_threshold * 100:
        return STATUS_CAUTION
    return STATUS_ON_TRACK


def _pick(messages: tuple[str, ...], day: date) -> str:
    return messages[day.day % len(messages)]


def budget_message(
    status: str,
    remaining: float,
    spent: float,
    limit: float,
    day: date,
) -> str:
    """Motivational message for the daily-budget status badge."""
    if limit <= 0:
        return NO_SALARY_MESSAGE
    if status == STATUS_EXCEEDED:
        over = abs(min(remaining, 0.0))
        return _pick(EXCEEDED_MESSAGES, day).format(over=f"{over:,.0f}")
    if status == STATUS_CAUTION:
        return _pick(CAUTION_MESSAGES, day).format(remaining=f"{max(remaining, 0):,.0f}")
    return _pick(ON_TRACK_MESSAGES, day).format(remaining=f"{max(remaining, 0):,.0f}")


def build_today_status(
    *,
    day: date,
    total_days: int,
    days_remaining: int,
    per_day_budget: float,
    spent_today: float,
    expense_count: int,
    weekday: str,
) -> dict[str, object]:
    """Build the ``TodayBudgetStatus`` payload for the API responses."""
    spent_today = round_money(spent_today)
    remaining = round_money(per_day_budget - spent_today)
    percent = spent_percent(spent_today, per_day_budget)
    status = budget_status(percent)
    return {
        "date": day,
        "weekday": weekday,
        "day_index": day.day,
        "days_in_month": total_days,
        "days_remaining_in_month": days_remaining,
        "daily_limit": round_money(per_day_budget),
        "spent": spent_today,
        "remaining": remaining,
        "percent_used": percent,
        "status": status,
        "message": budget_message(status, remaining, spent_today, per_day_budget, day),
        "expense_count": expense_count,
    }
