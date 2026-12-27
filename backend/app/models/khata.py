from datetime import date
from uuid import UUID

from sqlalchemy import CheckConstraint, ForeignKey, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.company import Company
from app.models.enums import ENTRY_TYPES, RECEIPT_STATUSES, one_of
from app.models.types import CreatedAt, Money, UuidPk


class KhataLedgerTransaction(Base):
    __tablename__ = "khata_ledger_transactions"
    __table_args__ = (CheckConstraint(one_of("entry_type", ENTRY_TYPES), name="ck_ledger_entry_type"),)

    id: Mapped[UuidPk]
    company_id: Mapped[UUID] = mapped_column(ForeignKey("companies.id"), index=True)
    order_id: Mapped[UUID | None] = mapped_column(ForeignKey("orders.id"))
    entry_type: Mapped[str] = mapped_column(String(10))
    amount: Mapped[Money]
    balance_after: Mapped[Money]
    note: Mapped[str | None]
    created_at: Mapped[CreatedAt]


class KhataReceipt(Base):
    __tablename__ = "khata_receipts"
    __table_args__ = (CheckConstraint(one_of("status", RECEIPT_STATUSES), name="ck_receipts_status"),)

    id: Mapped[UuidPk]
    company_id: Mapped[UUID] = mapped_column(ForeignKey("companies.id"), index=True)
    from_date: Mapped[date]
    to_date: Mapped[date]
    total_chai_qty: Mapped[int] = mapped_column(server_default=text("0"))
    total_chai_amount: Mapped[Money] = mapped_column(server_default=text("0.00"))
    total_coffee_qty: Mapped[int] = mapped_column(server_default=text("0"))
    total_coffee_amount: Mapped[Money] = mapped_column(server_default=text("0.00"))
    total_snacks_qty: Mapped[int] = mapped_column(server_default=text("0"))
    total_snacks_amount: Mapped[Money] = mapped_column(server_default=text("0.00"))
    total_lunch_qty: Mapped[int] = mapped_column(server_default=text("0"))
    total_lunch_amount: Mapped[Money] = mapped_column(server_default=text("0.00"))
    total_amount_due: Mapped[Money]
    sent_via_whatsapp: Mapped[bool] = mapped_column(server_default=text("false"))
    sent_via_email: Mapped[bool] = mapped_column(server_default=text("false"))
    sent_via_sms: Mapped[bool] = mapped_column(server_default=text("false"))
    status: Mapped[str] = mapped_column(String(20), server_default=text("'PENDING'"))
    created_at: Mapped[CreatedAt]

    company: Mapped[Company] = relationship()
