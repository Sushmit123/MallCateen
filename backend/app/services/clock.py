"""All "today" / "this month" logic runs in the canteen's own timezone."""

from datetime import date, datetime, time, timedelta

from app.core.config import settings


def now() -> datetime:
    return datetime.now(settings.tz)


def today() -> date:
    return now().date()


def day_start(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=settings.tz)


def bounds(from_date: date, to_date: date) -> tuple[datetime, datetime]:
    """Half-open [start, end) range covering both dates completely."""
    return day_start(from_date), day_start(to_date + timedelta(days=1))
