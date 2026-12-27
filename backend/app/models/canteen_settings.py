from datetime import datetime, time

from sqlalchemy import CheckConstraint, DateTime, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class CanteenSettings(Base):
    __tablename__ = "canteen_settings"
    __table_args__ = (CheckConstraint("id = 1", name="ck_settings_single_row"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    canteen_name: Mapped[str] = mapped_column(String(100))
    is_open: Mapped[bool] = mapped_column(server_default=text("true"))
    closed_message: Mapped[str | None]
    open_time: Mapped[time] = mapped_column(server_default=text("'10:00'"))
    close_time: Mapped[time] = mapped_column(server_default=text("'21:30'"))
    auto_close_enabled: Mapped[bool] = mapped_column(server_default=text("false"))
    last_order_reminder_mins: Mapped[int] = mapped_column(server_default=text("15"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
