"""User related helpers: bootstrap, lookup and salary updates."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import User, UserSettings


def get_user(db: Session, user_id: int) -> User | None:
    """Fetch a user by primary key."""
    return db.get(User, user_id)


def get_user_by_email(db: Session, email: str) -> User | None:
    """Fetch a user by email (case insensitive)."""
    query = select(User).where(User.email == email.strip().lower())
    return db.execute(query).scalars().first()


def get_first_user(db: Session) -> User | None:
    """Return the oldest user - used as the implicit "current user"."""
    query = select(User).order_by(User.id.asc()).limit(1)
    return db.execute(query).scalars().first()


def ensure_settings(db: Session, user: User) -> UserSettings:
    """Return the settings row for ``user``, creating it when missing."""
    if user.settings is None:
        settings = UserSettings(user_id=user.id)
        db.add(settings)
        db.commit()
        db.refresh(user)
        db.refresh(settings)
        return settings
    return user.settings


def create_user(
    db: Session,
    *,
    name: str,
    email: str,
    hashed_password: str | None = None,
    monthly_salary: float = 0.0,
) -> User:
    """Create a user together with its default settings row."""
    user = User(
        name=name.strip(),
        email=email.strip().lower(),
        hashed_password=hashed_password,
        monthly_salary=Decimal(str(round(float(monthly_salary), 2))),
    )
    db.add(user)
    db.flush()
    db.add(UserSettings(user_id=user.id))
    db.commit()
    db.refresh(user)
    return user


def get_or_create_default_user(db: Session) -> User:
    """Return the bootstrap user, creating it (and its settings) on first run."""
    settings = get_settings()
    user = get_user_by_email(db, settings.default_user_email) or get_first_user(db)
    if user is None:
        user = create_user(
            db,
            name=settings.default_user_name,
            email=settings.default_user_email,
            monthly_salary=settings.default_user_salary,
        )
    ensure_settings(db, user)
    return user


def update_salary(db: Session, user: User, monthly_salary: float) -> User:
    """Persist a new monthly salary. The daily split is derived, never stored."""
    user.monthly_salary = Decimal(str(round(float(monthly_salary), 2)))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
