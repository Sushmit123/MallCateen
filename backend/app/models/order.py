from uuid import UUID

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, Sequence, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.company import Company
from app.models.enums import ORDER_STATUSES, PAYMENT_MODES, PAYMENT_STATUSES, one_of
from app.models.menu_item import MenuItem
from app.models.types import CreatedAt, Money, Timestamp, UuidPk
from app.models.user import User

order_number_seq = Sequence("orders_order_number_seq", start=1001, metadata=Base.metadata)


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint(one_of("payment_mode", PAYMENT_MODES), name="ck_orders_payment_mode"),
        CheckConstraint(one_of("payment_status", PAYMENT_STATUSES), name="ck_orders_payment_status"),
        CheckConstraint(one_of("order_status", ORDER_STATUSES), name="ck_orders_status"),
        Index("ix_orders_created_at", "created_at"),
        Index("ix_orders_status", "order_status"),
    )

    id: Mapped[UuidPk]
    order_number: Mapped[int] = mapped_column(
        Integer, order_number_seq, server_default=order_number_seq.next_value(), unique=True
    )
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), index=True)
    company_id: Mapped[UUID | None] = mapped_column(ForeignKey("companies.id"), index=True)
    payment_mode: Mapped[str] = mapped_column(String(20))
    payment_status: Mapped[str] = mapped_column(String(20), server_default=text("'PENDING'"))
    order_status: Mapped[str] = mapped_column(String(20), server_default=text("'PENDING'"))
    total_amount: Mapped[Money]
    notes: Mapped[str | None]
    created_at: Mapped[CreatedAt]
    brewing_at: Mapped[Timestamp | None]
    ready_at: Mapped[Timestamp | None]
    completed_at: Mapped[Timestamp | None]

    user: Mapped[User] = relationship()
    company: Mapped[Company | None] = relationship()
    items: Mapped[list["OrderItem"]] = relationship(back_populates="order", cascade="all, delete-orphan")

    @property
    def user_name(self) -> str:
        return self.user.full_name

    @property
    def company_name(self) -> str | None:
        return self.company.company_name if self.company else None

    @property
    def prep_time_mins(self) -> int:
        """The kitchen works in parallel, so an order takes as long as its slowest item."""
        return max((i.menu_item.prep_time_mins for i in self.items if i.menu_item), default=5)


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (CheckConstraint("quantity > 0", name="ck_order_items_quantity"),)

    id: Mapped[UuidPk]
    order_id: Mapped[UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    # SET NULL lets a menu item be deleted; the snapshots below keep old orders and receipts intact
    menu_item_id: Mapped[UUID | None] = mapped_column(ForeignKey("menu_items.id", ondelete="SET NULL"))
    item_name_snapshot: Mapped[str] = mapped_column(String(120))
    category_snapshot: Mapped[str] = mapped_column(String(30))
    customization: Mapped[str | None] = mapped_column(String(100))
    quantity: Mapped[int]
    unit_price: Mapped[Money]
    subtotal: Mapped[Money]

    order: Mapped[Order] = relationship(back_populates="items")
    menu_item: Mapped[MenuItem | None] = relationship()
