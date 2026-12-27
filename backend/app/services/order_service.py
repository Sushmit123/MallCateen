from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import Select, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import MenuItem, Order, OrderItem, User
from app.schemas.order import OrderCreate
from app.services import khata_service, settings_service

NEXT_STATUSES = {
    "PENDING": {"BREWING", "CANCELLED"},
    "BREWING": {"READY", "CANCELLED"},
    "READY": {"COMPLETED"},
    "COMPLETED": set(),
    "CANCELLED": set(),
}


def bad_request(message: str) -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, message)


def orders_query() -> Select[tuple[Order]]:
    """Orders with everything OrderOut needs, loaded without N+1 queries."""
    return select(Order).options(
        joinedload(Order.user),
        joinedload(Order.company),
        selectinload(Order.items).joinedload(OrderItem.menu_item),
    )


def get_order(db: Session, order_id: UUID) -> Order:
    order = db.scalar(orders_query().where(Order.id == order_id).execution_options(populate_existing=True))
    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return order


def place_order(db: Session, user: User, data: OrderCreate) -> Order:
    canteen = settings_service.describe(settings_service.get_settings_row(db))
    if not canteen.accepting_orders:
        raise HTTPException(status.HTTP_409_CONFLICT, canteen.closed_message or "The canteen is closed right now")

    menu = {
        item.id: item
        for item in db.scalars(select(MenuItem).where(MenuItem.id.in_({line.menu_item_id for line in data.items})))
    }
    items: list[OrderItem] = []
    for line in data.items:
        item = menu.get(line.menu_item_id)
        if item is None:
            raise bad_request("An item in your cart is no longer on the menu")
        if not item.is_in_stock:
            raise bad_request(f"{item.name} is sold out right now")
        items.append(
            OrderItem(
                menu_item_id=item.id,
                item_name_snapshot=item.name,
                category_snapshot=item.category,
                customization=line.customization,
                quantity=line.quantity,
                unit_price=item.price,  # always the server's price, never the client's
                subtotal=item.price * line.quantity,
            )
        )
    total = sum((i.subtotal for i in items), Decimal("0.00"))

    order = Order(
        user_id=user.id, payment_mode=data.payment_mode, total_amount=total, notes=data.notes, items=items
    )
    if data.payment_mode == "KHATA":
        _charge_to_khata(db, user, order)
    else:
        db.add(order)
    db.commit()
    return get_order(db, order.id)


def _charge_to_khata(db: Session, user: User, order: Order) -> None:
    if user.user_type != "KHATA" or user.company_id is None:
        raise bad_request("Your account is not linked to a company Khata")
    company = khata_service.lock_company(db, user.company_id)
    if company.status != "ACTIVE":
        raise bad_request(f"The Khata tab of {company.company_name} is not active")
    if company.current_balance + order.total_amount > company.credit_limit:
        raise bad_request(f"{company.company_name} has reached its Khata credit limit")
    if user.auto_deduct_limit is not None:
        if khata_service.spent_this_month(db, user.id) + order.total_amount > user.auto_deduct_limit:
            raise bad_request("This order crosses your monthly Khata limit")

    order.company_id = company.id
    order.payment_status = "ON_TAB"
    db.add(order)
    db.flush()
    db.refresh(order, ["order_number"])
    khata_service.post_entry(
        db, company, "DEBIT", order.total_amount, f"Order #{order.order_number}", order_id=order.id
    )


def change_status(db: Session, order_id: UUID, new_status: str, only_pending: bool = False) -> Order:
    order = get_order(db, order_id)
    company = None
    if new_status == "CANCELLED" and order.payment_mode == "KHATA":
        # Always lock company before order, the same sequence used when a payment is recorded
        company = khata_service.lock_company(db, order.company_id)
    order = db.scalar(
        select(Order).where(Order.id == order_id).with_for_update().execution_options(populate_existing=True)
    )
    if only_pending and order.order_status != "PENDING":
        raise bad_request("The kitchen has already started on this order")
    if new_status not in NEXT_STATUSES[order.order_status]:
        raise bad_request(f"An order that is {order.order_status} cannot become {new_status}")

    now = datetime.now(timezone.utc)
    order.order_status = new_status
    if new_status == "BREWING":
        order.brewing_at = now
    elif new_status == "READY":
        order.ready_at = now
    elif new_status == "COMPLETED":
        order.completed_at = now
        if order.payment_mode != "KHATA":
            order.payment_status = "PAID"  # cash / UPI is collected at the counter on pickup
    elif company is not None:
        khata_service.post_entry(
            db, company, "CREDIT", order.total_amount, f"Order #{order.order_number} cancelled", order_id=order.id
        )
    db.commit()
    return get_order(db, order_id)
