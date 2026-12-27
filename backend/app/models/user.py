from uuid import UUID

from sqlalchemy import CheckConstraint, ForeignKey, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.company import Company
from app.models.enums import USER_TYPES, one_of
from app.models.types import CreatedAt, Money, UuidPk


class User(Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint(one_of("user_type", USER_TYPES), name="ck_users_type"),)

    id: Mapped[UuidPk]
    company_id: Mapped[UUID | None] = mapped_column(ForeignKey("companies.id"), index=True)
    user_type: Mapped[str] = mapped_column(String(20))
    full_name: Mapped[str] = mapped_column(String(100))
    mobile_number: Mapped[str] = mapped_column(String(20), unique=True)
    access_name: Mapped[str | None] = mapped_column(String(100), unique=True)
    password_hash: Mapped[str | None] = mapped_column(Text)
    auto_deduct_limit: Mapped[Money | None]
    notify_order_ready: Mapped[bool] = mapped_column(server_default=text("true"))
    notify_whatsapp_receipt: Mapped[bool] = mapped_column(server_default=text("true"))
    notify_sms_receipt: Mapped[bool] = mapped_column(server_default=text("false"))
    favorite_tea: Mapped[str | None] = mapped_column(String(100))
    favorite_snack: Mapped[str | None] = mapped_column(String(100))
    is_blocked: Mapped[bool] = mapped_column(server_default=text("false"))
    created_at: Mapped[CreatedAt]

    company: Mapped[Company | None] = relationship(lazy="joined")
