"""Database backed analytics used by the budget, stats and transaction routes."""

from __future__ import annotations

from datetime import date, datetime, timedelta

from sqlalchemy import Select, case, func, or_, select
from sqlalchemy.orm import Session

from ..models import Transaction
from ..utils.time import day_bounds, month_bounds

MAX_STREAK_LOOKBACK_DAYS = 180


def _base_query(user_id: int) -> Select[tuple[Transaction]]:
    return select(Transaction).where(Transaction.user_id == user_id)


def _to_float(value: object) -> float:
    return float(value) if value is not None else 0.0


def sum_by_type(
    db: Session,
    user_id: int,
    start: datetime | None = None,
    end: datetime | None = None,
) -> tuple[float, float]:
    """Return ``(total_income, total_expense)`` within an optional range."""
    query = (
        select(Transaction.type, func.coalesce(func.sum(Transaction.amount), 0))
        .where(Transaction.user_id == user_id)
        .group_by(Transaction.type)
    )
    if start is not None:
        query = query.where(Transaction.date >= start)
    if end is not None:
        query = query.where(Transaction.date <= end)

    totals = {"income": 0.0, "expense": 0.0}
    for transaction_type, total in db.execute(query).all():
        totals[str(transaction_type)] = round(_to_float(total), 2)
    return totals["income"], totals["expense"]


def range_expense(
    db: Session, user_id: int, start: datetime, end: datetime
) -> tuple[float, int]:
    """Total expense amount and expense count inside ``[start, end]``."""
    query = (
        select(
            func.coalesce(func.sum(Transaction.amount), 0),
            func.count(Transaction.id),
        )
        .where(Transaction.user_id == user_id)
        .where(Transaction.type == "expense")
        .where(Transaction.date >= start)
        .where(Transaction.date <= end)
    )
    total, count = db.execute(query).one()
    return round(_to_float(total), 2), int(count or 0)


def range_income(db: Session, user_id: int, start: datetime, end: datetime) -> float:
    """Total income amount inside ``[start, end]``."""
    query = (
        select(func.coalesce(func.sum(Transaction.amount), 0))
        .where(Transaction.user_id == user_id)
        .where(Transaction.type == "income")
        .where(Transaction.date >= start)
        .where(Transaction.date <= end)
    )
    return round(_to_float(db.execute(query).scalar()), 2)


def transaction_count(db: Session, user_id: int) -> int:
    """Total number of transactions stored for the user."""
    query = select(func.count(Transaction.id)).where(Transaction.user_id == user_id)
    return int(db.execute(query).scalar() or 0)


def recent_transactions(db: Session, user_id: int, limit: int = 5) -> list[Transaction]:
    """Most recent transactions, newest first."""
    query = (
        _base_query(user_id)
        .order_by(Transaction.date.desc(), Transaction.id.desc())
        .limit(limit)
    )
    return list(db.execute(query).scalars().all())


def transactions_on_day(db: Session, user_id: int, day: date) -> list[Transaction]:
    """Every transaction recorded on ``day`` (newest first)."""
    start, end = day_bounds(day)
    query = (
        _base_query(user_id)
        .where(Transaction.date >= start)
        .where(Transaction.date <= end)
        .order_by(Transaction.date.desc(), Transaction.id.desc())
    )
    return list(db.execute(query).scalars().all())


def filter_transactions(
    db: Session,
    user_id: int,
    *,
    search: str | None = None,
    category: str | None = None,
    transaction_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> tuple[list[Transaction], int, float, float]:
    """Filtered transaction list plus ``(count, income, expense)`` totals.

    The totals always describe the *whole* filtered result set, not just the
    returned page, so the client can show an accurate summary.
    """
    conditions = [Transaction.user_id == user_id]
    if search:
        pattern = f"%{search.strip().lower()}%"
        conditions.append(
            or_(
                func.lower(Transaction.title).like(pattern),
                func.lower(Transaction.category).like(pattern),
            )
        )
    if category:
        conditions.append(func.lower(Transaction.category) == category.strip().lower())
    if transaction_type:
        conditions.append(Transaction.type == transaction_type)
    if start_date:
        conditions.append(Transaction.date >= day_bounds(start_date)[0])
    if end_date:
        conditions.append(Transaction.date <= day_bounds(end_date)[1])

    income_expr = func.coalesce(
        func.sum(case((Transaction.type == "income", Transaction.amount), else_=0)), 0
    )
    expense_expr = func.coalesce(
        func.sum(case((Transaction.type == "expense", Transaction.amount), else_=0)), 0
    )
    totals_query = select(
        func.count(Transaction.id), income_expr, expense_expr
    ).where(*conditions)
    count, income, expense = db.execute(totals_query).one()

    query = (
        select(Transaction)
        .where(*conditions)
        .order_by(Transaction.date.desc(), Transaction.id.desc())
        .offset(offset)
    )
    if limit is not None:
        query = query.limit(limit)

    items = list(db.execute(query).scalars().all())
    return items, int(count or 0), round(_to_float(income), 2), round(_to_float(expense), 2)


def daily_expense_totals(
    db: Session, user_id: int, start: date, end: date
) -> dict[date, float]:
    """Map of ``day -> total expense`` for the inclusive ``[start, end]`` range."""
    query = (
        select(
            func.date(Transaction.date), func.coalesce(func.sum(Transaction.amount), 0)
        )
        .where(Transaction.user_id == user_id)
        .where(Transaction.type == "expense")
        .where(Transaction.date >= day_bounds(start)[0])
        .where(Transaction.date <= day_bounds(end)[1])
        .group_by(func.date(Transaction.date))
    )
    totals: dict[date, float] = {}
    for raw_day, total in db.execute(query).all():
        parsed = _as_date(raw_day)
        if parsed is not None:
            totals[parsed] = round(_to_float(total), 2)
    return totals


def _as_date(value: object) -> date | None:
    """Normalise the driver specific ``date()`` result to :class:`datetime.date`."""
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None
    return None


def savings_streak_days(
    db: Session,
    user_id: int,
    per_day_budget: float,
    today: date,
    max_lookback: int = MAX_STREAK_LOOKBACK_DAYS,
) -> int:
    """Consecutive days (ending yesterday) that stayed inside the daily limit.

    A day with no spending counts as a kept day, but days *before the account's
    first transaction* are not counted - a brand-new user must not start with a
    180-day streak.  The streak stops at the first day that exceeded the
    allowance or when the lookback window ends.
    """
    if per_day_budget <= 0:
        return 0

    first_entry = db.execute(
        select(func.min(Transaction.date)).where(Transaction.user_id == user_id)
    ).scalar()
    if first_entry is None:
        return 0

    first_day = first_entry.date() if isinstance(first_entry, datetime) else first_entry
    yesterday = today - timedelta(days=1)
    start = max(today - timedelta(days=max_lookback), first_day)
    if start > yesterday:
        return 0

    totals = daily_expense_totals(db, user_id, start, yesterday)

    streak = 0
    cursor = yesterday
    while cursor >= start and streak < max_lookback:
        if totals.get(cursor, 0.0) <= per_day_budget:
            streak += 1
            cursor -= timedelta(days=1)
        else:
            break
    return streak


def month_totals(
    db: Session, user_id: int, day: date
) -> tuple[float, float, float, int]:
    """``(monthly_income, monthly_expense, monthly_net, month_expense_count)``."""
    start, end = month_bounds(day)
    income = range_income(db, user_id, start, end)
    expense, count = range_expense(db, user_id, start, end)
    return income, expense, round(income - expense, 2), count
