from datetime import date, timedelta
from typing import Annotated
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select

from app.core.deps import CurrentAdmin, DbSession
from app.models import Company, KhataLedgerTransaction, KhataReceipt
from app.schemas.khata import (
    ChannelSent,
    CompanyOut,
    KhataSummary,
    PaymentIn,
    ReceiptCreate,
    ReceiptOut,
    ReceiptPreview,
    ReceiptWithLinks,
    TransactionOut,
)
from app.services import analytics_service, clock, khata_service, pdf_service, settings_service

router = APIRouter(prefix="/khata", tags=["Khata book"])


def get_company(db: DbSession, company_id: UUID) -> Company:
    company = db.get(Company, company_id)
    if company is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company not found")
    return company


def check_range(from_date: date, to_date: date) -> None:
    if from_date > to_date:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "From date must be before the to date")


@router.get("/summary", response_model=KhataSummary, summary="Khata totals (admin)")
def summary(_: CurrentAdmin, db: DbSession):
    today = clock.today()
    top = analytics_service.company_rank(db, today.replace(day=1), today, category="CHAI", limit=1)
    return KhataSummary(
        total_pending=db.scalar(select(func.coalesce(func.sum(Company.current_balance), 0))),
        active_companies=db.scalar(select(func.count()).select_from(Company).where(Company.status == "ACTIVE")),
        top_chai_company=top[0]["company"] if top else None,
        top_chai_cups=top[0]["quantity"] if top else 0,
        reminders_today=db.scalar(
            select(func.count()).select_from(KhataReceipt).where(
                KhataReceipt.created_at >= clock.day_start(today), KhataReceipt.status != "PENDING"
            )
        ),
    )


@router.post("/companies/{company_id}/payments", response_model=TransactionOut, status_code=status.HTTP_201_CREATED,
             summary="Mark paid: record a full or part payment (admin)")
def add_payment(company_id: UUID, data: PaymentIn, _: CurrentAdmin, db: DbSession):
    return khata_service.record_payment(db, company_id, data.amount, data.note)


@router.get("/companies/{company_id}/transactions", response_model=list[TransactionOut],
            summary="Ledger entries of a company (admin)")
def transactions(company_id: UUID, _: CurrentAdmin, db: DbSession, limit: Annotated[int, Query(ge=1, le=500)] = 50):
    get_company(db, company_id)
    return db.scalars(
        select(KhataLedgerTransaction)
        .where(KhataLedgerTransaction.company_id == company_id)
        .order_by(KhataLedgerTransaction.created_at.desc())
        .limit(limit)
    ).all()


@router.get("/ledger.pdf", summary="Download the ledger as PDF (admin)")
def ledger_pdf(_: CurrentAdmin, db: DbSession, days: Annotated[int, Query(ge=1, le=366)] = 30):
    since = clock.day_start(clock.today() - timedelta(days=days - 1))
    entries: dict[UUID, list[KhataLedgerTransaction]] = {}
    for entry in db.scalars(
        select(KhataLedgerTransaction)
        .where(KhataLedgerTransaction.created_at >= since)
        .order_by(KhataLedgerTransaction.created_at)
    ):
        entries.setdefault(entry.company_id, []).append(entry)
    companies = db.scalars(select(Company).where(Company.status != "PENDING").order_by(Company.company_name))
    sections = [(c, entries.get(c.id, [])) for c in companies]
    return pdf_service.ledger(settings_service.get_settings_row(db).canteen_name, sections, days)


# ---------- Receipts ----------
@router.get("/receipts/preview", response_model=ReceiptPreview, summary="Preview a date-range receipt (admin)")
def preview_receipt(company_id: UUID, from_date: date, to_date: date, _: CurrentAdmin, db: DbSession):
    check_range(from_date, to_date)
    company = get_company(db, company_id)
    lines = khata_service.receipt_lines(db, company_id, from_date, to_date)
    return ReceiptPreview(
        company=CompanyOut.model_validate(company),
        active_staff=khata_service.active_staff(db, company_id),
        from_date=from_date,
        to_date=to_date,
        lines=lines,
        total_amount_due=sum((line["amount"] for line in lines), khata_service.ZERO),
    )


@router.get("/receipts/pdf", summary="Download a date-range receipt as PDF (admin)")
def receipt_pdf(company_id: UUID, from_date: date, to_date: date, _: CurrentAdmin, db: DbSession):
    check_range(from_date, to_date)
    return pdf_service.receipt(
        settings_service.get_settings_row(db).canteen_name,
        get_company(db, company_id),
        khata_service.active_staff(db, company_id),
        from_date,
        to_date,
        khata_service.receipt_lines(db, company_id, from_date, to_date),
    )


@router.post("/receipts", response_model=ReceiptWithLinks, status_code=status.HTTP_201_CREATED,
             summary="Save a receipt and get ready-to-send WhatsApp / SMS / email links (admin)")
def create_receipt(data: ReceiptCreate, _: CurrentAdmin, db: DbSession):
    company = get_company(db, data.company_id)
    receipt = khata_service.create_receipt(db, company, data.from_date, data.to_date)
    canteen = settings_service.get_settings_row(db).canteen_name
    period = f"{pdf_service.day(data.from_date)} to {pdf_service.day(data.to_date)}"
    message = (
        f"Hello {company.manager_name or company.company_name}! Khata receipt from {canteen} for "
        f"{company.company_name}, {period}: ₹{receipt.total_amount_due:,.2f}. "
        f"Current outstanding balance: ₹{company.current_balance:,.2f}. Thank you!"
    )
    text = quote(message)
    email_link = None
    if company.billing_email:
        email_link = f"mailto:{quote(company.billing_email, safe='@')}?subject={quote(f'Khata receipt {period}')}&body={text}"
    return ReceiptWithLinks(
        **ReceiptOut.model_validate(receipt).model_dump(),
        whatsapp_link=f"https://wa.me/{company.contact_phone.lstrip('+')}?text={text}",
        sms_link=f"sms:{company.contact_phone}?body={text}",
        email_link=email_link,
    )


@router.post("/receipts/{receipt_id}/sent", response_model=ReceiptOut, summary="Mark a receipt as sent (admin)")
def mark_sent(receipt_id: UUID, data: ChannelSent, _: CurrentAdmin, db: DbSession):
    receipt = db.get(KhataReceipt, receipt_id)
    if receipt is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Receipt not found")
    setattr(receipt, f"sent_via_{data.channel}", True)
    if receipt.status == "PENDING":
        receipt.status = "SENT"
    db.commit()
    return receipt
