"""Pytest fixtures: a temporary SQLite database and an HTTP test client."""

from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

import pytest

# The application reads its configuration at import time, so the test database
# must be configured *before* ``app`` is imported.
_TEST_DB_PATH = Path(tempfile.gettempdir()) / "spentra_test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.as_posix()}"
os.environ["SEED_DEMO_DATA"] = "false"
os.environ["APP_TIMEZONE"] = "Asia/Kolkata"

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal, drop_all, create_all  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Transaction, User, UserSettings  # noqa: E402
from app.services.users import create_user, ensure_settings  # noqa: E402
from app.utils.time import day_bounds, today_local  # noqa: E402

TEST_SALARY = 30000.0


@pytest.fixture(scope="session", autouse=True)
def _schema() -> None:
    """Create a fresh schema once per test session."""
    drop_all()
    create_all()
    yield
    drop_all()


@pytest.fixture()
def db():
    """A clean database session."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def user(db) -> User:
    """A user with a known salary and an empty transaction history."""
    # Child rows first: SQLite does not enforce ON DELETE CASCADE by default.
    db.query(Transaction).delete()
    db.query(UserSettings).delete()
    db.query(User).delete()
    db.commit()

    created = create_user(
        db,
        name="Inti Tarun Sai Kumar",
        email="tarun.sai@example.com",
        monthly_salary=TEST_SALARY,
    )
    ensure_settings(db, created)
    return created


@pytest.fixture()
def client(user) -> TestClient:
    """HTTP client acting as the seeded user."""
    with TestClient(app) as test_client:
        test_client.headers.update({"X-User-Id": str(user.id)})
        yield test_client


@pytest.fixture()
def today():
    """Today's date in the application timezone."""
    return today_local()


@pytest.fixture()
def today_bounds(today):
    """Start/end datetimes of today."""
    return day_bounds(today)
