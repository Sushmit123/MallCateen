from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models import Company, KhataLedgerTransaction, KhataReceipt, Order, OrderItem, User
from app.models.enums import CATEGORIES
from app.services import clock

ZERO = Decimal("0.00")


def lock_company(db: Session, company_id: UUID) -> Company:
    """Row lock, so two simultaneous charges can never both read the same balance."""
    company = db.scalar(
        select(Company).where(Company.id == company_id).with_for_update().execution_options(populate_existing=True)
    )
    if company is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company not found")
    return company


def post_entry(
    db: Session, company: Company, entry_type: str, amount: Decimal, note: str, order_id: UUID | None = None
) -> KhataLedgerTransaction:
    """Only place that changes a balance. The company must already be locked with lock_company()."""
    company.current_balance += amount if entry_type == "DEBIT" else -amount
    entry = KhataLedgerTransaction(
        company_id=company.id,
        order_id=order_id,
        entry_type=entry_type,
        amount=amount,
        balance_after=company.current_balance,
        note=note,
    )
    db.add(entry)
    return entry


def record_payment(db: Session, company_id: UUID, amount: Decimal, note: str | None) -> KhataLedgerTransaction:
    company = lock_company(db, company_id)
    if amount > company.current_balance:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, f"Only ₹{company.current_balance} is pending for {company.company_name}"
        )
    entry = post_entry(db, company, "CREDIT", amount, note or "Khata settlement")
    if company.current_balance == 0:
        db.execute(
            update(Order)
            .where(Order.company_id == company.id, Order.payment_status == "ON_TAB")
            .values(payment_status="PAID")
        )
        db.execute(
            update(KhataReceipt)
            .where(KhataReceipt.company_id == company.id, KhataReceipt.status != "PAID")
            .values(status="PAID")
        )
    db.commit()
    db.refresh(entry)
    return entry


def spent_this_month(db: Session, user_id: UUID) -> Decimal:
    start = clock.day_start(clock.today().replace(day=1))
    return db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), ZERO)).where(
            Order.user_id == user_id,
            Order.payment_mode == "KHATA",
            Order.order_status != "CANCELLED",
            Order.created_at >= start,
        )
    )


def active_staff(db: Session, company_id: UUID) -> int:
    return db.scalar(
        select(func.count()).select_from(User).where(User.company_id == company_id, User.is_blocked.is_(False))
    )


def receipt_lines(db: Session, company_id: UUID, from_date: date, to_date: date) -> list[dict]:
    """Totals per category for every non-cancelled Khata order in the range."""
    start, end = clock.bounds(from_date, to_date)
    rows = db.execute(
        select(
            OrderItem.category_snapshot,
            OrderItem.item_name_snapshot,
            func.sum(OrderItem.quantity),
            func.sum(OrderItem.subtotal),
        )
        .join(Order)
        .where(
            Order.company_id == company_id,
            Order.payment_mode == "KHATA",
            Order.order_status != "CANCELLED",
            Order.created_at >= start,
            Order.created_at < end,
        )
        .group_by(OrderItem.category_snapshot, OrderItem.item_name_snapshot)
        .order_by(func.sum(OrderItem.quantity).desc())
    ).all()
    lines = {c: {"category": c, "quantity": 0, "amount": ZERO, "item_names": []} for c in CATEGORIES}
    for category, name, quantity, amount in rows:
        line = lines[category]
        line["quantity"] += quantity
        line["amount"] += amount
        line["item_names"].append(name)
    return list(lines.values())


def create_receipt(db: Session, company: Company, from_date: date, to_date: date) -> KhataReceipt:
    lines = {line["category"]: line for line in receipt_lines(db, company.id, from_date, to_date)}
    total = sum((line["amount"] for line in lines.values()), ZERO)
    if total == 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "There are no Khata orders in this date range")
    # The table has no cold-drink columns, so cold drinks are only part of total_amount_due
    receipt = KhataReceipt(company_id=company.id, from_date=from_date, to_date=to_date, total_amount_due=total)
    for category in ("CHAI", "COFFEE", "SNACKS", "LUNCH"):
        setattr(receipt, f"total_{category.lower()}_qty", lines[category]["quantity"])
        setattr(receipt, f"total_{category.lower()}_amount", lines[category]["amount"])
    db.add(receipt)
    db.commit()
    db.refresh(receipt)
    return receipt
