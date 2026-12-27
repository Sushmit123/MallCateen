from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.schemas.common import Money, OrmModel, optional_text, reject_nulls

Category = Literal["CHAI", "COFFEE", "SNACKS", "LUNCH", "COLD_DRINKS"]
ItemName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Price = Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2)]
PrepTime = Annotated[int, Field(ge=1, le=240)]


class MenuItemOut(OrmModel):
    id: UUID
    name: str
    description: str | None
    category: str
    price: Money
    prep_time_mins: int
    is_in_stock: bool
    sugar_customizable: bool
    icon_key: str | None
    updated_at: datetime


class MenuItemAdminOut(MenuItemOut):
    sold_today: int


class MenuItemCreate(BaseModel):
    name: ItemName
    description: optional_text(255) = None
    category: Category
    price: Price
    prep_time_mins: PrepTime = 5
    is_in_stock: bool = True
    sugar_customizable: bool = False
    icon_key: optional_text(50) = None


class MenuItemUpdate(BaseModel):
    name: ItemName | None = None
    description: optional_text(255) = None
    category: Category | None = None
    price: Price | None = None
    prep_time_mins: PrepTime | None = None
    is_in_stock: bool | None = None
    sugar_customizable: bool | None = None
    icon_key: optional_text(50) = None

    @model_validator(mode="after")
    def no_nulls(self):
        reject_nulls(self, "name", "category", "price", "prep_time_mins", "is_in_stock", "sugar_customizable")
        return self


class BulkPriceAdjust(BaseModel):
    categories: list[Category] = Field(min_length=1)
    mode: Literal["PERCENT", "AMOUNT"]
    value: Decimal = Field(description="Negative values lower the price", max_digits=8, decimal_places=2)
