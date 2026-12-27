from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select

from app.core.deps import CurrentAdmin, CurrentUser, DbSession
from app.models import Order
from app.schemas.order import LiveOrders, OrderCounts, OrderCreate, OrderOut, StatusChange
from app.services import clock, order_service

router = APIRouter(prefix="/orders", tags=["Orders"])

ACTIVE = ("PENDING", "BREWING", "READY")


def count_orders(db: DbSession) -> OrderCounts:
    counts = dict(
        db.execute(
            select(Order.order_status, func.count()).where(Order.order_status.in_(ACTIVE)).group_by(Order.order_status)
        ).all()
    )
    completed = db.scalar(
        select(func.count()).select_from(Order).where(
            Order.order_status == "COMPLETED", Order.completed_at >= clock.day_start(clock.today())
        )
    )
    return OrderCounts(
        pending=counts.get("PENDING", 0),
        brewing=counts.get("BREWING", 0),
        ready=counts.get("READY", 0),
        completed_today=completed,
    )


# ---------- Customer ----------
@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED, summary="Place an order")
def place_order(data: OrderCreate, user: CurrentUser, db: DbSession):
    return order_service.place_order(db, user, data)


@router.get("/mine", response_model=list[OrderOut], summary="My recent orders")
def my_orders(user: CurrentUser, db: DbSession, limit: Annotated[int, Query(ge=1, le=100)] = 20):
    return db.scalars(
        order_service.orders_query().where(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(limit)
    ).all()


def own_order(db: DbSession, user: CurrentUser, order_id: UUID) -> Order:
    order = order_service.get_order(db, order_id)
    if order.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return order


@router.get("/mine/{order_id}", response_model=OrderOut, summary="Track one of my orders")
def my_order(order_id: UUID, user: CurrentUser, db: DbSession):
    return own_order(db, user, order_id)


@router.post("/mine/{order_id}/cancel", response_model=OrderOut, summary="Cancel my order before brewing starts")
def cancel_my_order(order_id: UUID, user: CurrentUser, db: DbSession):
    own_order(db, user, order_id)
    return order_service.change_status(db, order_id, "CANCELLED", only_pending=True)


# ---------- Admin ----------
@router.get("/counts", response_model=OrderCounts, summary="Order counts for the sidebar (admin)")
def order_counts(_: CurrentAdmin, db: DbSession):
    return count_orders(db)


@router.get("/live", response_model=LiveOrders, summary="Kanban board: active orders and today's completed (admin)")
def live_orders(_: CurrentAdmin, db: DbSession):
    active = db.scalars(
        order_service.orders_query().where(Order.order_status.in_(ACTIVE)).order_by(Order.created_at)
    ).all()
    completed = db.scalars(
        order_service.orders_query()
        .where(Order.order_status == "COMPLETED", Order.completed_at >= clock.day_start(clock.today()))
        .order_by(Order.completed_at.desc())
        .limit(50)
    ).all()
    return LiveOrders(counts=count_orders(db), orders=[*active, *completed])


@router.get("/user/{user_id}", response_model=list[OrderOut], summary="Order history of a customer (admin)")
def user_orders(user_id: UUID, _: CurrentAdmin, db: DbSession, limit: Annotated[int, Query(ge=1, le=100)] = 30):
    return db.scalars(
        order_service.orders_query().where(Order.user_id == user_id).order_by(Order.created_at.desc()).limit(limit)
    ).all()


@router.patch("/{order_id}/status", response_model=OrderOut, summary="Move an order to its next status (admin)")
def change_status(order_id: UUID, data: StatusChange, _: CurrentAdmin, db: DbSession):
    return order_service.change_status(db, order_id, data.order_status)
