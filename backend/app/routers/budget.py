"""Budget endpoints."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Query

from ..dependencies import CurrentUser, DbSession
from ..schemas import DailyBudgetOut
from ..services import reporting

router = APIRouter(prefix="/budget", tags=["budget"])


@router.get("/daily", response_model=DailyBudgetOut)
def get_daily_budget(
    db: DbSession,
    user: CurrentUser,
    day: date | None = Query(
        default=None,
        description="Optional ISO date used to compute the budget slice. Defaults to today.",
    ),
) -> DailyBudgetOut:
    """Return the auto-split daily budget for the current month.

    Response highlights:

    * ``total_days`` - real number of days in the current month
    * ``per_day_budget`` - ``monthly_salary / total_days``
    * ``today.spent`` - total expenses recorded today
    * ``today.remaining`` - what is still available today
    * ``today.message`` - motivational status badge text
    * ``today_transactions`` - today's expense/income log
    """
    return DailyBudgetOut.model_validate(reporting.build_daily_budget(db, user, day))
