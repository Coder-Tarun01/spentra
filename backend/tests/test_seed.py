"""Tests for the demo data seeder (also covers the datetime handling)."""

from __future__ import annotations

from datetime import datetime

from app.config import get_settings
from app.models import Transaction
from app.seed import DEMO_TRANSACTIONS, seed_demo_data
from app.utils.time import today_local


def test_seed_demo_data_creates_salary_and_expenses(db, user, monkeypatch):
    monkeypatch.setattr(get_settings(), "seed_demo_data", True)

    seed_demo_data(db)

    rows = db.query(Transaction).filter(Transaction.user_id == user.id).all()
    # Every demo row plus the monthly salary credit.
    assert len(rows) == len(DEMO_TRANSACTIONS) + 1
    assert all(isinstance(row.date, datetime) for row in rows)

    titles = {row.title for row in rows}
    assert "Swiggy Food Delivery" in titles
    assert "Monthly Salary Credit" in titles

    today_rows = [row for row in rows if row.date.date() == today_local()]
    assert len(today_rows) == 4


def test_seed_demo_data_is_idempotent(db, user, monkeypatch):
    monkeypatch.setattr(get_settings(), "seed_demo_data", True)

    seed_demo_data(db)
    first_count = db.query(Transaction).count()
    seed_demo_data(db)

    assert db.query(Transaction).count() == first_count


def test_seed_demo_data_skipped_when_disabled(db, user, monkeypatch):
    monkeypatch.setattr(get_settings(), "seed_demo_data", False)

    seed_demo_data(db)

    assert db.query(Transaction).count() == 0
