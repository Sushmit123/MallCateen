from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.models import CanteenSettings
from app.schemas.settings import SettingsOut
from app.services import clock


def get_settings_row(db: Session) -> CanteenSettings:
    row = db.get(CanteenSettings, 1)
    if row is None:
        row = CanteenSettings(id=1, canteen_name="Mall Bites Canteen")
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def minutes_to_close(row: CanteenSettings, now: datetime) -> int | None:
    """Minutes left until closing, or None when outside operating hours (supports closing after midnight)."""
    opens = now.replace(hour=row.open_time.hour, minute=row.open_time.minute, second=0, microsecond=0)
    if opens > now:
        opens -= timedelta(days=1)
    closes = opens.replace(hour=row.close_time.hour, minute=row.close_time.minute)
    if closes <= opens:
        closes += timedelta(days=1)
    return int((closes - now).total_seconds() // 60) if now < closes else None


def describe(row: CanteenSettings) -> SettingsOut:
    left = minutes_to_close(row, clock.now()) if row.auto_close_enabled else None
    accepting = row.is_open and (not row.auto_close_enabled or left is not None)
    closing_soon = accepting and left is not None and left <= row.last_order_reminder_mins
    return SettingsOut(
        **{c.key: getattr(row, c.key) for c in CanteenSettings.__table__.columns if c.key != "id"},
        accepting_orders=accepting,
        closing_in_mins=left if closing_soon else None,
    )
