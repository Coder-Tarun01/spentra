"""Demo data seeding - mirrors the transactions shown in the UI previews."""

from __future__ import annotations

from datetime import datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import get_settings
from .models import Transaction, User
from .services.users import get_or_create_default_user
from .utils.time import month_bounds, now_local, today_local

# (title, amount, category, type, days_ago, hour, minute)
DEMO_TRANSACTIONS: tuple[tuple[str, float, str, str, int, int, int], ...] = (
    ("Swiggy Food Delivery", 450, "Food", "expense", 0, 20, 30),
    ("Cafe Coffee Day", 150, "Food", "expense", 0, 10, 30),
    ("Swiggy Lunch", 300, "Food", "expense", 0, 13, 45),
    ("Freelance Project", 5000, "Freelance", "income", 0, 13, 15),
    ("D-Mart Groceries", 2120, "Groceries", "expense", 1, 14, 15),
    ("Electricity Bill", 1450, "Bills", "expense", 1, 11, 0),
    ("HP Petrol Pump", 500, "Transport", "expense", 2, 10, 0),
    ("Amazon Shopping", 1899, "Shopping", "expense", 4, 18, 20),
    ("Apollo Pharmacy", 780, "Health", "expense", 5, 19, 5),
)


def _month_salary_transaction(user: User) -> Transaction | None:
    """Salary credit for the current month (day 1, 09:00)."""
    first_day, _ = month_bounds(today_local())
    if float(user.monthly_salary or 0) <= 0:
        return None
    return Transaction(
        user_id=user.id,
        title="Monthly Salary Credit",
        amount=Decimal(str(round(float(user.monthly_salary), 2))),
        category="Salary",
        type="income",
        date=first_day.replace(hour=9, minute=0),
    )


def seed_demo_data(db: Session) -> User:
    """Ensure the bootstrap user exists and (optionally) seed demo rows.

    Seeding only happens when the ``transactions`` table is still empty so
    restarting the server never duplicates data.
    """
    settings = get_settings()
    user = get_or_create_default_user(db)

    if not settings.seed_demo_data:
        return user

    existing = db.execute(
        select(func.count(Transaction.id)).where(Transaction.user_id == user.id)
    ).scalar()
    if existing:
        return user

    rows: list[Transaction] = []
    salary_row = _month_salary_transaction(user)
    if salary_row is not None:
        rows.append(salary_row)

    today = today_local()
    now = now_local()
    for title, amount, category, txn_type, days_ago, hour, minute in DEMO_TRANSACTIONS:
        day = today - timedelta(days=days_ago)
        stamp = datetime.combine(day, time(hour=hour, minute=minute))
        if stamp > now:
            stamp = now
        rows.append(
            Transaction(
                user_id=user.id,
                title=title,
                amount=Decimal(str(round(amount, 2))),
                category=category,
                type=txn_type,
                date=stamp,
            )
        )

    db.add_all(rows)
    db.commit()
    db.refresh(user)
    return user
