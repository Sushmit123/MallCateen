from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import CATEGORIES, one_of
from app.models.types import Money, UuidPk


class MenuItem(Base):
    __tablename__ = "menu_items"
    __table_args__ = (CheckConstraint(one_of("category", CATEGORIES), name="ck_menu_items_category"),)

    id: Mapped[UuidPk]
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(String(255))
    category: Mapped[str] = mapped_column(String(30), index=True)
    price: Mapped[Money]
    prep_time_mins: Mapped[int] = mapped_column(server_default=text("5"))
    is_in_stock: Mapped[bool] = mapped_column(server_default=text("true"))
    sugar_customizable: Mapped[bool] = mapped_column(server_default=text("false"))
    icon_key: Mapped[str | None] = mapped_column(String(50))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
