"""Pydantic request / response schemas for the Spentra API."""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from .models import TRANSACTION_TYPES

TransactionType = Literal["income", "expense"]
BudgetStatus = Literal["on_track", "caution", "exceeded"]

ORM_CONFIG = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------
class UserBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr


class UserCreate(UserBase):
    monthly_salary: float = Field(default=0.0, ge=0, le=100_000_000)


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    email: EmailStr | None = None


class UserOut(UserBase):
    model_config = ORM_CONFIG

    id: int
    monthly_salary: float
    created_at: datetime
    first_name: str
    initials: str
    has_password: bool = False


# ---------------------------------------------------------------------------
# Authentication
# ---------------------------------------------------------------------------
class UserRegister(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=4, max_length=128)
    monthly_salary: float = Field(default=0.0, ge=0, le=100_000_000)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class VerifyPasswordRequest(BaseModel):
    password: str = Field(..., min_length=1)
    email: EmailStr | None = None


class SetPasswordRequest(BaseModel):
    new_password: str = Field(..., min_length=4, max_length=128)
    current_password: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str = Field(..., min_length=4, max_length=10)
    new_password: str = Field(..., min_length=4, max_length=128)


class AuthResponse(BaseModel):
    user: UserOut
    message: str = "Authenticated successfully"


class SalaryUpdateRequest(BaseModel):
    """Payload for ``POST /api/users/salary``."""

    monthly_salary: float = Field(
        ...,
        ge=0,
        le=100_000_000,
        description="Gross monthly salary in the user's currency.",
        examples=[30000],
    )
    user_id: int | None = Field(
        default=None,
        description="Optional target user id; defaults to the current user.",
    )

    @field_validator("monthly_salary")
    @classmethod
    def _round_salary(cls, value: float) -> float:
        return round(float(value), 2)


# ---------------------------------------------------------------------------
# User settings (notification toggles & preferences)
# ---------------------------------------------------------------------------
class UserSettingsOut(BaseModel):
    model_config = ORM_CONFIG

    morning_alert_enabled: bool
    morning_alert_time: str = "09:00 AM"
    evening_summary_enabled: bool
    evening_summary_time: str = "09:00 PM"
    dark_mode_enabled: bool
    biometric_lock_enabled: bool
    currency: str
    updated_at: datetime


class UserSettingsUpdate(BaseModel):
    morning_alert_enabled: bool | None = None
    morning_alert_time: str | None = Field(default=None, max_length=20)
    evening_summary_enabled: bool | None = None
    evening_summary_time: str | None = Field(default=None, max_length=20)
    dark_mode_enabled: bool | None = None
    biometric_lock_enabled: bool | None = None
    currency: str | None = Field(default=None, min_length=3, max_length=8)


# ---------------------------------------------------------------------------
# Transactions
# ---------------------------------------------------------------------------
class TransactionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160, examples=["Swiggy Food Delivery"])
    amount: float = Field(..., gt=0, le=100_000_000, examples=[450])
    category: str = Field(default="Other", min_length=1, max_length=60, examples=["Food"])
    type: TransactionType = Field(default="expense", examples=["expense"])
    date: datetime | None = Field(
        default=None,
        description="Transaction timestamp. Defaults to now in the app timezone.",
    )
    source_ref: str | None = Field(
        default=None,
        max_length=255,
        description=(
            "Fingerprint of the source message (SMS). Sending the same reference "
            "twice is idempotent: the already stored transaction is returned "
            "instead of creating a duplicate. Manual entries omit it."
        ),
    )

    @field_validator("title", "category")
    @classmethod
    def _strip(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @field_validator("amount")
    @classmethod
    def _round_amount(cls, value: float) -> float:
        return round(float(value), 2)

    @field_validator("type")
    @classmethod
    def _valid_type(cls, value: str) -> str:
        if value not in TRANSACTION_TYPES:
            raise ValueError(f"type must be one of {TRANSACTION_TYPES}")
        return value


class TransactionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    amount: float | None = Field(default=None, gt=0, le=100_000_000)
    category: str | None = Field(default=None, min_length=1, max_length=60)
    type: TransactionType | None = None
    date: datetime | None = None


class TransactionOut(BaseModel):
    model_config = ORM_CONFIG

    id: int
    user_id: int
    title: str
    amount: float
    category: str
    type: TransactionType
    date: datetime
    created_at: datetime
    source_ref: str | None = None


class TransactionFilters(BaseModel):
    search: str | None = None
    category: str | None = None
    type: TransactionType | None = None
    start_date: date | None = None
    end_date: date | None = None


class TransactionListOut(BaseModel):
    """Envelope returned by ``GET /api/transactions``."""

    items: list[TransactionOut]
    total: int
    total_income: float
    total_expense: float
    net: float
    filters: TransactionFilters


class CategoryOut(BaseModel):
    name: str
    type: Literal["income", "expense", "both"]
    icon: str


# ---------------------------------------------------------------------------
# Daily budget
# ---------------------------------------------------------------------------
class TodayBudgetStatus(BaseModel):
    """Today's slice of the auto-split monthly salary."""

    date: date
    weekday: str
    day_index: int
    days_in_month: int
    days_remaining_in_month: int
    daily_limit: float
    spent: float
    remaining: float
    percent_used: float
    status: BudgetStatus
    message: str
    expense_count: int


class DailyBudgetOut(BaseModel):
    """Response for ``GET /api/budget/daily``."""

    month: int
    year: int
    month_name: str
    total_days: int
    day_index: int
    days_remaining: int
    monthly_salary: float
    per_day_budget: float
    monthly_spent: float
    monthly_remaining: float
    currency: str
    today: TodayBudgetStatus
    today_transactions: list[TransactionOut]


class SalaryUpdateResponse(BaseModel):
    """Response for ``POST /api/users/salary``."""

    user: UserOut
    settings: UserSettingsOut
    budget: DailyBudgetOut
    message: str


# ---------------------------------------------------------------------------
# Dashboard stats
# ---------------------------------------------------------------------------
class DashboardStatsOut(BaseModel):
    """Response for ``GET /api/stats/dashboard``."""

    user: UserOut
    currency: str
    month: int
    year: int
    month_name: str
    days_in_month: int
    day_index: int
    per_day_budget: float
    monthly_salary: float
    total_balance: float
    total_income: float
    total_expense: float
    monthly_income: float
    monthly_spent: float
    remaining_budget: float
    spent_percent: float
    savings_streak_days: int
    transaction_count: int
    today: TodayBudgetStatus
    recent_transactions: list[TransactionOut]


# ---------------------------------------------------------------------------
# Misc
# ---------------------------------------------------------------------------
class HealthOut(BaseModel):
    status: Literal["ok"] = "ok"
    service: str
    version: str
    timezone: str
    database: str


class MessageOut(BaseModel):
    message: str
