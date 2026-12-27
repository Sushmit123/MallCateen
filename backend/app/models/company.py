from sqlalchemy import CheckConstraint, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import COMPANY_STATUSES, one_of
from app.models.types import CreatedAt, Money, UuidPk


class Company(Base):
    __tablename__ = "companies"
    __table_args__ = (CheckConstraint(one_of("status", COMPANY_STATUSES), name="ck_companies_status"),)

    id: Mapped[UuidPk]
    company_name: Mapped[str] = mapped_column(String(150), unique=True)
    wing_or_location: Mapped[str | None] = mapped_column(String(150))
    manager_name: Mapped[str | None] = mapped_column(String(100))
    contact_phone: Mapped[str] = mapped_column(String(20))
    billing_email: Mapped[str | None] = mapped_column(String(150))
    credit_limit: Mapped[Money] = mapped_column(server_default=text("10000.00"))
    current_balance: Mapped[Money] = mapped_column(server_default=text("0.00"))
    status: Mapped[str] = mapped_column(String(20), server_default=text("'ACTIVE'"))
    created_at: Mapped[CreatedAt]
