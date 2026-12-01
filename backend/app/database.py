"""SQLAlchemy engine / session factory and the declarative base class."""

from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings

settings = get_settings()

# SQLite (used by the test-suite) does not support the same pool arguments as
# PostgreSQL, so the connect args are adapted to the dialect in use.
_connect_args: dict[str, object] = {}
if settings.database_url.startswith("sqlite"):
    _connect_args["check_same_thread"] = False

engine = create_engine(
    settings.database_url,
    echo=settings.sql_echo,
    future=True,
    pool_pre_ping=True,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(
    bind=engine,
    class_=Session,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Declarative base class shared by every ORM model."""


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_all() -> None:
    """Create every table that does not exist yet."""
    # Imported here so the models are registered on ``Base.metadata``.
    from . import models  # noqa: F401  (side-effect import)

    Base.metadata.create_all(bind=engine)


def drop_all() -> None:
    """Drop every table (used by the test-suite)."""
    from . import models  # noqa: F401  (side-effect import)

    Base.metadata.drop_all(bind=engine)
