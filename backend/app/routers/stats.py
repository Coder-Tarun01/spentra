"""Dashboard statistics endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Query

from ..dependencies import CurrentUser, DbSession
from ..schemas import DashboardStatsOut
from ..services import reporting

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/dashboard", response_model=DashboardStatsOut)
def get_dashboard_stats(
    db: DbSession,
    user: CurrentUser,
    recent_limit: int = Query(default=5, ge=1, le=50),
) -> DashboardStatsOut:
    """Return every metric the Dashboard screen needs in one call.

    Includes the all-time balance, the current month spend/income, the
    today-budget status and the most recent transactions.
    """
    return DashboardStatsOut.model_validate(
        reporting.build_dashboard_stats(db, user, recent_limit=recent_limit)
    )
