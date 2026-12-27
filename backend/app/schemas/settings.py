from datetime import datetime, time

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import Name, OrmModel, optional_text, reject_nulls


class SettingsOut(OrmModel):
    canteen_name: str
    is_open: bool
    closed_message: str | None
    open_time: time
    close_time: time
    auto_close_enabled: bool
    last_order_reminder_mins: int
    updated_at: datetime
    accepting_orders: bool
    closing_in_mins: int | None


class SettingsUpdate(BaseModel):
    canteen_name: Name | None = None
    is_open: bool | None = None
    closed_message: optional_text(300) = None
    open_time: time | None = None
    close_time: time | None = None
    auto_close_enabled: bool | None = None
    last_order_reminder_mins: int | None = Field(None, ge=0, le=240)

    @model_validator(mode="after")
    def no_nulls(self):
        reject_nulls(
            self, "canteen_name", "is_open", "open_time", "close_time",
            "auto_close_enabled", "last_order_reminder_mins",
        )
        return self
