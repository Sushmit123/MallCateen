from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import Money, OrmModel, optional_text


class OrderLineIn(BaseModel):
    menu_item_id: UUID
    quantity: int = Field(ge=1, le=50)
    customization: optional_text(100) = None


class OrderCreate(BaseModel):
    payment_mode: Literal["KHATA", "UPI", "CASH"]
    notes: optional_text(300) = None
    items: list[OrderLineIn] = Field(min_length=1, max_length=50)


class OrderItemOut(OrmModel):
    id: UUID
    menu_item_id: UUID | None
    item_name_snapshot: str
    category_snapshot: str
    customization: str | None
    quantity: int
    unit_price: Money
    subtotal: Money


class OrderOut(OrmModel):
    id: UUID
    order_number: int
    user_id: UUID
    user_name: str
    company_id: UUID | None
    company_name: str | None
    payment_mode: str
    payment_status: str
    order_status: str
    total_amount: Money
    notes: str | None
    prep_time_mins: int
    created_at: datetime
    brewing_at: datetime | None
    ready_at: datetime | None
    completed_at: datetime | None
    items: list[OrderItemOut]


class OrderCounts(BaseModel):
    pending: int
    brewing: int
    ready: int
    completed_today: int


class LiveOrders(BaseModel):
    counts: OrderCounts
    orders: list[OrderOut]


class StatusChange(BaseModel):
    order_status: Literal["BREWING", "READY", "COMPLETED", "CANCELLED"]
