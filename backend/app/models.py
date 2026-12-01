"""SQLAlchemy ORM models: users, transactions and per-user settings."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base
from .utils.time import now_local

TRANSACTION_TYPES: tuple[str, ...] = ("income", "expense")


class User(Base):
    """A Spentra account holder."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), nullable=False, unique=True, index=True)
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    monthly_salary: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=now_local
    )

    transactions: Mapped[list["Transaction"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    settings: Mapped["UserSettings | None"] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        lazy="selectin",
    )

    @property
    def first_name(self) -> str:
        """First word of the user's name (used for the greeting header)."""
        return self.name.split(" ")[0] if self.name else "there"

    @property
    def initials(self) -> str:
        """Two letter initials shown inside the avatar bubble."""
        parts = [part for part in self.name.split(" ") if part]
        if not parts:
            return "SP"
        if len(parts) == 1:
            return parts[0][:2].upper()
        return (parts[0][0] + parts[-1][0]).upper()

    @property
    def has_password(self) -> bool:
        """True if the user has configured an email password."""
        return bool(self.hashed_password)


class Transaction(Base):
    """A single income or expense entry."""

    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint(
            "type IN ('income', 'expense')", name="ck_transactions_type_valid"
        ),
        CheckConstraint("amount > 0", name="ck_transactions_amount_positive"),
        # One stored row per source message. The reference is a fingerprint of the
        # SMS that produced the transaction, so re-scanning the inbox (or the
        # native receiver racing the JS importer) can never double-book it.
        UniqueConstraint("user_id", "source_ref", name="uq_transactions_user_source_ref"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    category: Mapped[str] = mapped_column(
        String(60), nullable=False, default="Other", index=True
    )
    type: Mapped[str] = mapped_column(
        SAEnum(*TRANSACTION_TYPES, name="transaction_type", native_enum=False, length=10),
        nullable=False,
        index=True,
    )
    date: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, index=True, default=now_local
    )
    source_ref: Mapped[str | None] = mapped_column(
        String(255), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=now_local
    )

    user: Mapped[User] = relationship(back_populates="transactions")


class UserSettings(Base):
    """Notification / appearance preferences for a user.

    Kept in its own table so the ``users`` table stays exactly as specified
    (``id``, ``name``, ``email``, ``monthly_salary``, ``created_at``).
    """

    __tablename__ = "user_settings"
    __table_args__ = (UniqueConstraint("user_id", name="uq_user_settings_user_id"),)

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Morning motivation alert
    morning_alert_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    morning_alert_time: Mapped[str] = mapped_column(
        String(20), nullable=False, default="09:00 AM"
    )
    # Night summary report
    evening_summary_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    evening_summary_time: Mapped[str] = mapped_column(
        String(20), nullable=False, default="09:00 PM"
    )
    dark_mode_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    biometric_lock_enabled: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True
    )
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=now_local, onupdate=now_local
    )

    user: Mapped[User] = relationship(back_populates="settings")
