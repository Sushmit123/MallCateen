from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import Mobile, Money, MoneyIn, Name, OrmModel, Password, optional_text, reject_nulls


class CompanyBrief(OrmModel):
    id: UUID
    company_name: str
    wing_or_location: str | None
    manager_name: str | None
    status: str
    current_balance: Money
    credit_limit: Money


class UserOut(OrmModel):
    id: UUID
    user_type: str
    full_name: str
    mobile_number: str
    access_name: str | None
    auto_deduct_limit: Money | None
    notify_order_ready: bool
    notify_whatsapp_receipt: bool
    notify_sms_receipt: bool
    favorite_tea: str | None
    favorite_snack: str | None
    is_blocked: bool
    created_at: datetime
    company: CompanyBrief | None


class ProfileUpdate(BaseModel):
    full_name: Name | None = None
    access_name: Name | None = None
    auto_deduct_limit: MoneyIn | None = None
    notify_order_ready: bool | None = None
    notify_whatsapp_receipt: bool | None = None
    notify_sms_receipt: bool | None = None
    favorite_tea: optional_text(100) = None
    favorite_snack: optional_text(100) = None

    @model_validator(mode="after")
    def no_nulls(self):
        reject_nulls(self, "full_name", "notify_order_ready", "notify_whatsapp_receipt", "notify_sms_receipt")
        return self


class MobileChange(BaseModel):
    mobile_number: Mobile
    otp: str


class PasswordChange(BaseModel):
    current_password: str
    new_password: Password


class UserCreate(BaseModel):
    user_type: Literal["SINGLE", "KHATA"]
    full_name: Name
    mobile_number: Mobile
    company_id: UUID | None = None
    access_name: Name | None = None
    password: Password | None = None
    auto_deduct_limit: MoneyIn | None = None

    @model_validator(mode="after")
    def khata_needs_login(self):
        if self.user_type == "KHATA" and not (self.company_id and self.access_name and self.password):
            raise ValueError("Khata users need a company, an access name and a password")
        return self


class UserAdminUpdate(BaseModel):
    full_name: Name | None = None
    mobile_number: Mobile | None = None
    access_name: Name | None = None
    password: Password | None = None
    auto_deduct_limit: MoneyIn | None = None
    is_blocked: bool | None = None

    @model_validator(mode="after")
    def no_nulls(self):
        reject_nulls(self, "full_name", "mobile_number", "is_blocked", "password")
        return self


class UserPage(BaseModel):
    total: int = Field(description="Users matching the filters, ignoring limit")
    items: list[UserOut]


class CustomerStats(BaseModel):
    total_users: int
    partner_companies: int
    khata_users: int
    single_users: int
    blocked: int
