"""Timezone aware date helpers.

Spentra is a single timezone application: every transaction timestamp is
stored as a *naive* datetime expressed in ``settings.app_timezone``
(``Asia/Kolkata`` by default).  Keeping the storage naive avoids the
PostgreSQL/SQLite aware-datetime differences and makes "today" queries
trivial, which is exactly what the daily-budget feature needs.
"""

from __future__ import annotations

import calendar
from datetime import date, datetime, time, timedelta, timezone, tzinfo
from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from ..config import get_settings

MONTH_NAMES: tuple[str, ...] = (
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
)

WEEKDAY_NAMES: tuple[str, ...] = (
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
)


@lru_cache
def app_timezone() -> tzinfo:
    """Return the configured timezone.

    ``tzdata`` is installed on Windows (where ``zoneinfo`` ships without a
    system database).  Should the requested key still be unavailable the
    machine's local timezone is used so the API keeps working.
    """
    configured = get_settings().app_timezone
    try:
        return ZoneInfo(configured)
    except (ZoneInfoNotFoundError, ValueError, KeyError):
        local = datetime.now().astimezone().tzinfo
        return local or timezone.utc


def now_local() -> datetime:
    """Current wall-clock time in the application timezone (naive)."""
    return datetime.now(app_timezone()).replace(tzinfo=None, microsecond=0)


def today_local() -> date:
    """Current date in the application timezone."""
    return now_local().date()


def days_in_month(year: int, month: int) -> int:
    """Number of days in ``month`` of ``year`` (leap years included)."""
    return calendar.monthrange(year, month)[1]


def days_in_month_for(day: date) -> int:
    """Number of days in the month that ``day`` belongs to."""
    return days_in_month(day.year, day.month)


def month_name(month: int) -> str:
    """Human readable month name for ``month`` (1-12)."""
    return MONTH_NAMES[month - 1]


def weekday_name(day: date) -> str:
    """Human readable weekday name for ``day``."""
    return WEEKDAY_NAMES[day.weekday()]


def start_of_day(day: date) -> datetime:
    """Midnight at the start of ``day``."""
    return datetime.combine(day, time.min)


def end_of_day(day: date) -> datetime:
    """Last instant of ``day`` (23:59:59)."""
    return datetime.combine(day, time.max)


def day_bounds(day: date) -> tuple[datetime, datetime]:
    """Inclusive ``(start, end)`` datetimes covering ``day``."""
    return start_of_day(day), end_of_day(day)


def month_bounds(day: date) -> tuple[datetime, datetime]:
    """Inclusive ``(start, end)`` datetimes covering ``day``'s month."""
    first = day.replace(day=1)
    last = day.replace(day=days_in_month_for(day))
    return start_of_day(first), end_of_day(last)


def add_days(day: date, delta: int) -> date:
    """Return ``day`` shifted by ``delta`` days."""
    return day + timedelta(days=delta)


def day_index_in_month(day: date) -> int:
    """1-based position of ``day`` inside its month (``Oct 24`` -> ``24``)."""
    return day.day


def days_remaining_in_month(day: date) -> int:
    """Number of days left in the month *including* ``day``."""
    return days_in_month_for(day) - day.day + 1
