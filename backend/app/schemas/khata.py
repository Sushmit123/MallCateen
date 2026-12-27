from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.schemas.common import Mobile, Money, MoneyIn, OptionalEmail, OrmModel, optional_text, reject_nulls
from app.schemas.order import OrderOut

CompanyName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=150)]


class CompanyRequest(BaseModel):
    """Public form: a company asks for a Khata account (created as PENDING)."""

    company_name: CompanyName
    contact_phone: Mobile
    wing_or_location: optional_text(150) = None
    manager_name: optional_text(100) = None
    billing_email: OptionalEmail = None


class CompanyCreate(CompanyRequest):
    credit_limit: MoneyIn = Decimal("10000.00")


class CompanyUpdate(BaseModel):
    company_name: CompanyName | None = None
    contact_phone: Mobile | None = None
    wing_or_location: optional_text(150) = None
    manager_name: optional_text(100) = None
    billing_email: OptionalEmail = None
    credit_limit: MoneyIn | None = None
    status: Literal["ACTIVE", "BLOCKED", "PENDING"] | None = None

    @model_validator(mode="after")
    def no_nulls(self):
        reject_nulls(self, "company_name", "contact_phone", "credit_limit", "status")
        return self


class CompanyOut(OrmModel):
    id: UUID
    company_name: str
    wing_or_location: str | None
    manager_name: str | None
    contact_phone: str
    billing_email: str | None
    credit_limit: Money
    current_balance: Money
    status: str
    created_at: datetime


class CompanyRow(CompanyOut):
    user_count: int
    last_order_at: datetime | None
    last_order_items: str | None


class KhataSummary(BaseModel):
    total_pending: Money
    active_companies: int
    top_chai_company: str | None
    top_chai_cups: int
    reminders_today: int


class PaymentIn(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    note: optional_text(200) = None


class TransactionOut(OrmModel):
    id: UUID
    order_id: UUID | None
    entry_type: str
    amount: Money
    balance_after: Money
    note: str | None
    created_at: datetime


class ReceiptLine(BaseModel):
    category: str
    quantity: int
    amount: Money
    item_names: list[str]


class ReceiptPreview(BaseModel):
    company: CompanyOut
    active_staff: int
    from_date: date
    to_date: date
    lines: list[ReceiptLine]
    total_amount_due: Money


class ReceiptCreate(BaseModel):
    company_id: UUID
    from_date: date
    to_date: date

    @model_validator(mode="after")
    def ordered(self):
        if self.from_date > self.to_date:
            raise ValueError("From date must be before the to date")
        return self


class ReceiptOut(OrmModel):
    id: UUID
    company_id: UUID
    from_date: date
    to_date: date
    total_amount_due: Money
    sent_via_whatsapp: bool
    sent_via_email: bool
    sent_via_sms: bool
    status: str
    created_at: datetime


class ReceiptWithLinks(ReceiptOut):
    whatsapp_link: str
    sms_link: str
    email_link: str | None


class ChannelSent(BaseModel):
    channel: Literal["whatsapp", "email", "sms"]


class MyStatement(BaseModel):
    from_date: date
    to_date: date
    total: Money
    used_this_month: Money
    auto_deduct_limit: Money | None
    orders: list[OrderOut]
