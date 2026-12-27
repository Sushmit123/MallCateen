from decimal import ROUND_HALF_UP, Decimal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import case, func, select

from app.core.deps import CurrentAdmin, DbSession
from app.models import MenuItem, Order, OrderItem
from app.models.enums import CATEGORIES
from app.schemas.menu import BulkPriceAdjust, MenuItemAdminOut, MenuItemCreate, MenuItemOut, MenuItemUpdate
from app.services import clock

router = APIRouter(prefix="/menu", tags=["Menu"])

MENU_ORDER = (case({c: i for i, c in enumerate(CATEGORIES)}, value=MenuItem.category), MenuItem.name)


def get_item(db: DbSession, item_id: UUID) -> MenuItem:
    item = db.get(MenuItem, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Menu item not found")
    return item


@router.get("", response_model=list[MenuItemOut], summary="Menu for customers")
def list_menu(db: DbSession):
    return db.scalars(select(MenuItem).order_by(*MENU_ORDER)).all()


@router.get("/admin", response_model=list[MenuItemAdminOut], summary="Menu with today's sales (admin)")
def list_menu_admin(_: CurrentAdmin, db: DbSession):
    sold = (
        select(OrderItem.menu_item_id, func.sum(OrderItem.quantity).label("quantity"))
        .join(Order)
        .where(Order.created_at >= clock.day_start(clock.today()), Order.order_status != "CANCELLED")
        .group_by(OrderItem.menu_item_id)
        .subquery()
    )
    rows = db.execute(
        select(MenuItem, func.coalesce(sold.c.quantity, 0))
        .outerjoin(sold, sold.c.menu_item_id == MenuItem.id)
        .order_by(*MENU_ORDER)
    )
    return [
        MenuItemAdminOut(**MenuItemOut.model_validate(item).model_dump(), sold_today=quantity)
        for item, quantity in rows
    ]


@router.post("", response_model=MenuItemOut, status_code=status.HTTP_201_CREATED, summary="Add a menu item (admin)")
def create_item(data: MenuItemCreate, _: CurrentAdmin, db: DbSession):
    item = MenuItem(**data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.post("/bulk-price", response_model=list[MenuItemOut], summary="Raise or lower prices together (admin)")
def bulk_price(data: BulkPriceAdjust, _: CurrentAdmin, db: DbSession):
    items = db.scalars(select(MenuItem).where(MenuItem.category.in_(data.categories)).with_for_update()).all()
    for item in items:
        change = item.price * data.value / 100 if data.mode == "PERCENT" else data.value
        price = (item.price + change).quantize(Decimal("1"), ROUND_HALF_UP)  # whole rupees
        if price < 1 or price >= 10**8:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"This would make {item.name} cost ₹{price}")
        item.price = price
    db.commit()
    for item in items:
        db.refresh(item)
    return items


@router.patch("/{item_id}", response_model=MenuItemOut, summary="Edit a menu item or its stock (admin)")
def update_item(item_id: UUID, data: MenuItemUpdate, _: CurrentAdmin, db: DbSession):
    item = get_item(db, item_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a menu item (admin)")
def delete_item(item_id: UUID, _: CurrentAdmin, db: DbSession):
    db.delete(get_item(db, item_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
