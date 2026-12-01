"""User, salary and preference endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from ..dependencies import CurrentUser, DbSession
from ..schemas import (
    DailyBudgetOut,
    SalaryUpdateRequest,
    SalaryUpdateResponse,
    UserCreate,
    UserOut,
    UserSettingsOut,
    UserSettingsUpdate,
    UserUpdate,
)
from ..services import reporting
from ..services.users import create_user, ensure_settings, get_user, get_user_by_email, update_salary

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserCreate, db: DbSession) -> UserOut:
    """Create a new Spentra account."""
    if get_user_by_email(db, payload.email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists",
        )
    user = create_user(
        db,
        name=payload.name,
        email=payload.email,
        monthly_salary=payload.monthly_salary,
    )
    return UserOut.model_validate(user)


@router.get("/me", response_model=UserOut)
def read_current_user(user: CurrentUser) -> UserOut:
    """Return the profile of the acting user."""
    return UserOut.model_validate(user)


@router.put("/me", response_model=UserOut)
def update_current_user(payload: UserUpdate, user: CurrentUser, db: DbSession) -> UserOut:
    """Update name / email of the acting user."""
    data = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "email" in data:
        existing = get_user_by_email(db, str(data["email"]))
        if existing is not None and existing.id != user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )
        user.email = str(data["email"]).strip().lower()
    if "name" in data:
        user.name = str(data["name"]).strip()
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/{user_id}", response_model=UserOut)
def read_user(user_id: int, db: DbSession) -> UserOut:
    """Return a single user by id."""
    user = get_user(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return UserOut.model_validate(user)


@router.post("/salary", response_model=SalaryUpdateResponse)
def set_monthly_salary(
    payload: SalaryUpdateRequest, user: CurrentUser, db: DbSession
) -> SalaryUpdateResponse:
    """Update the monthly salary and return the recalculated daily budget.

    The per-day allowance is *derived* on every request
    (``monthly_salary / days_in_current_month``) so changing the salary is
    instantly reflected everywhere without storing a duplicated value.
    """
    target = user
    if payload.user_id is not None and payload.user_id != user.id:
        found = get_user(db, payload.user_id)
        if found is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User {payload.user_id} not found",
            )
        target = found

    target = update_salary(db, target, payload.monthly_salary)
    settings = ensure_settings(db, target)
    budget_payload = reporting.build_daily_budget(db, target)

    return SalaryUpdateResponse(
        user=UserOut.model_validate(target),
        settings=UserSettingsOut.model_validate(settings),
        budget=DailyBudgetOut.model_validate(budget_payload),
        message=(
            f"Monthly salary updated to {payload.monthly_salary:,.2f}. "
            f"Daily allowance is now {budget_payload['per_day_budget']:,.2f} "
            f"across {budget_payload['total_days']} days."
        ),
    )


@router.get("/me/settings", response_model=UserSettingsOut)
def read_settings(user: CurrentUser, db: DbSession) -> UserSettingsOut:
    """Return the notification / appearance preferences."""
    return UserSettingsOut.model_validate(ensure_settings(db, user))


@router.put("/me/settings", response_model=UserSettingsOut)
def update_settings(
    payload: UserSettingsUpdate, user: CurrentUser, db: DbSession
) -> UserSettingsOut:
    """Patch the notification / appearance preferences.

    Used by the Profile screen for the ``8:00 AM`` morning motivation alert and
    the ``11:00 PM`` night summary toggles.
    """
    settings = ensure_settings(db, user)
    for field, value in payload.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(settings, field, value)
    db.add(settings)
    db.commit()
    db.refresh(settings)
    return UserSettingsOut.model_validate(settings)
