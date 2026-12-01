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
    """Create every table that does not exist yet, then apply light migrations."""
    # Imported here so the models are registered on ``Base.metadata``.
    from . import models  # noqa: F401  (side-effect import)

    Base.metadata.create_all(bind=engine)
    ensure_schema()


#: Columns and indexes added after the first release. ``create_all`` only creates
#: missing *tables*, so an existing database needs these statements to pick up a
#: new column. Every statement is idempotent.
_POSTGRES_MIGRATIONS: tuple[str, ...] = (
    "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS source_ref VARCHAR(255)",
    "CREATE UNIQUE INDEX IF NOT EXISTS uq_transactions_user_source_ref"
    " ON transactions (user_id, source_ref)",
    "CREATE INDEX IF NOT EXISTS ix_transactions_source_ref"
    " ON transactions (source_ref)",
)


def ensure_schema() -> None:
    """Apply the additive migrations that ``create_all`` cannot express.

    Only PostgreSQL needs this: SQLite (the test database) is always created from
    scratch, so the model definition is enough.
    """
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as connection:
        for statement in _POSTGRES_MIGRATIONS:
            connection.exec_driver_sql(statement)


def drop_all() -> None:
    """Drop every table (used by the test-suite)."""
    from . import models  # noqa: F401  (side-effect import)

    Base.metadata.drop_all(bind=engine)
