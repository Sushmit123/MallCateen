from datetime import date, timedelta
from typing import Literal

from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Company, Order, OrderItem
from app.models.enums import CATEGORIES, PAYMENT_MODES
from app.services import clock

Range = Literal["today", "yesterday", "last7", "month"]
DEFAULT_HOURS = range(9, 22)


def range_dates(name: Range) -> tuple[date, date]:
    today = clock.today()
    if name == "yesterday":
        return today - timedelta(days=1), today - timedelta(days=1)
    if name == "last7":
        return today - timedelta(days=6), today
    if name == "month":
        return today.replace(day=1), today
    return today, today


def _in_range(from_date: date, to_date: date) -> list:
    start, end = clock.bounds(from_date, to_date)
    return [Order.created_at >= start, Order.created_at < end, Order.order_status != "CANCELLED"]


def totals(db: Session, from_date: date, to_date: date) -> dict:
    count, revenue = db.execute(
        select(func.count(), func.coalesce(func.sum(Order.total_amount), 0)).where(*_in_range(from_date, to_date))
    ).one()
    return {"orders": count, "revenue": float(revenue)}


def hourly_demand(db: Session, from_date: date, to_date: date) -> list[dict]:
    hour = extract("hour", func.timezone(settings.timezone, Order.created_at))
    rows = db.execute(
        select(hour, OrderItem.category_snapshot, func.sum(OrderItem.quantity))
        .join(Order)
        .where(*_in_range(from_date, to_date), OrderItem.category_snapshot.in_(("CHAI", "COFFEE")))
        .group_by(hour, OrderItem.category_snapshot)
    ).all()
    found = {(int(h), category): int(quantity) for h, category, quantity in rows}
    hours = sorted({*DEFAULT_HOURS, *(h for h, _ in found)})
    if from_date == clock.today():  # hours that have not happened yet are not "zero sales"
        hours = [h for h in hours if h <= clock.now().hour]
    return [{"hour": h, "chai": found.get((h, "CHAI"), 0), "coffee": found.get((h, "COFFEE"), 0)} for h in hours]


def category_breakdown(db: Session, from_date: date, to_date: date) -> list[dict]:
    rows = dict(
        db.execute(
            select(OrderItem.category_snapshot, func.sum(OrderItem.quantity))
            .join(Order)
            .where(*_in_range(from_date, to_date))
            .group_by(OrderItem.category_snapshot)
        ).all()
    )
    return [{"category": c, "quantity": int(rows[c])} for c in CATEGORIES if rows.get(c)]


def top_items(db: Session, from_date: date, to_date: date, limit: int = 5) -> list[dict]:
    sold = func.sum(OrderItem.quantity)
    rows = db.execute(
        select(OrderItem.item_name_snapshot, OrderItem.category_snapshot, sold, func.sum(OrderItem.subtotal))
        .join(Order)
        .where(*_in_range(from_date, to_date))
        .group_by(OrderItem.item_name_snapshot, OrderItem.category_snapshot)
        .order_by(sold.desc(), OrderItem.item_name_snapshot)
        .limit(limit)
    ).all()
    return [{"name": n, "category": c, "quantity": int(q), "revenue": float(r)} for n, c, q, r in rows]


def payment_breakdown(db: Session, from_date: date, to_date: date) -> list[dict]:
    rows = {
        mode: (count, float(amount))
        for mode, count, amount in db.execute(
            select(Order.payment_mode, func.count(), func.sum(Order.total_amount))
            .where(*_in_range(from_date, to_date))
            .group_by(Order.payment_mode)
        )
    }
    return [{"mode": m, "orders": rows[m][0], "amount": rows[m][1]} for m in PAYMENT_MODES if m in rows]


def company_rank(
    db: Session, from_date: date, to_date: date, category: str | None = None, limit: int = 3
) -> list[dict]:
    quantity = func.sum(OrderItem.quantity)
    query = (
        select(Company.company_name, quantity)
        .select_from(OrderItem)
        .join(Order)
        .join(Company, Order.company_id == Company.id)
        .where(*_in_range(from_date, to_date))
        .group_by(Company.company_name)
        .order_by(quantity.desc(), Company.company_name)
        .limit(limit)
    )
    if category:
        query = query.where(OrderItem.category_snapshot == category)
    return [{"company": name, "quantity": int(q)} for name, q in db.execute(query)]


def average_brew_minutes(db: Session, from_date: date, to_date: date) -> float | None:
    seconds = db.scalar(
        select(func.avg(extract("epoch", Order.ready_at - Order.brewing_at))).where(
            *_in_range(from_date, to_date), Order.ready_at.is_not(None), Order.brewing_at.is_not(None)
        )
    )
    return round(float(seconds) / 60, 1) if seconds is not None else None


def report(db: Session, name: Range) -> dict:
    dates = range_dates(name)
    return {
        "from_date": dates[0],
        "to_date": dates[1],
        **totals(db, *dates),
        "hourly": hourly_demand(db, *dates),
        "top_items": top_items(db, *dates),
        "payments": payment_breakdown(db, *dates),
        "companies": company_rank(db, *dates),
    }
