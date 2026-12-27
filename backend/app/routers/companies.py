from uuid import UUID

from fastapi import APIRouter, status
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import distinct_on

from app.core.deps import CurrentAdmin, DbSession
from app.models import Company, Order, OrderItem, User
from app.schemas.common import Message
from app.schemas.khata import CompanyCreate, CompanyOut, CompanyRequest, CompanyRow, CompanyUpdate
from app.services.db_errors import commit_or_409
from app.services.khata_service import lock_company

router = APIRouter(prefix="/companies", tags=["Companies"])

DUPLICATE = "A company with this name already exists"


@router.get("", response_model=list[CompanyRow], summary="All companies with staff count and last order (admin)")
def list_companies(_: CurrentAdmin, db: DbSession):
    users = dict(
        db.execute(
            select(User.company_id, func.count())
            .where(User.company_id.is_not(None), User.is_blocked.is_(False))
            .group_by(User.company_id)
        ).all()
    )
    last_orders = (
        select(Order.id, Order.company_id, Order.created_at)
        .where(Order.company_id.is_not(None), Order.order_status != "CANCELLED")
        .ext(distinct_on(Order.company_id))
        .order_by(Order.company_id, Order.created_at.desc())
        .subquery()
    )
    last = {
        company_id: (created_at, names)
        for company_id, created_at, names in db.execute(
            select(
                last_orders.c.company_id,
                last_orders.c.created_at,
                func.string_agg(OrderItem.item_name_snapshot.distinct(), ", "),
            )
            .join(OrderItem, OrderItem.order_id == last_orders.c.id)
            .group_by(last_orders.c.company_id, last_orders.c.created_at)
        )
    }
    result = []
    for company in db.scalars(select(Company).order_by(Company.current_balance.desc(), Company.company_name)):
        last_at, last_items = last.get(company.id, (None, None))
        result.append(
            CompanyRow(
                **CompanyOut.model_validate(company).model_dump(),
                user_count=users.get(company.id, 0),
                last_order_at=last_at,
                last_order_items=last_items,
            )
        )
    return result


@router.post("", response_model=CompanyOut, status_code=status.HTTP_201_CREATED, summary="Register a company (admin)")
def create_company(data: CompanyCreate, _: CurrentAdmin, db: DbSession):
    company = Company(**data.model_dump())
    db.add(company)
    commit_or_409(db, DUPLICATE)
    db.refresh(company)
    return company


@router.post("/request", response_model=Message, status_code=status.HTTP_201_CREATED,
             summary="Ask for a Khata account (public, waits for admin approval)")
def request_account(data: CompanyRequest, db: DbSession):
    db.add(Company(**data.model_dump(), status="PENDING"))
    commit_or_409(db, DUPLICATE)
    return Message(message="Request sent! The canteen will contact you soon")


@router.patch("/{company_id}", response_model=CompanyOut, summary="Edit, approve or block a company (admin)")
def update_company(company_id: UUID, data: CompanyUpdate, _: CurrentAdmin, db: DbSession):
    company = lock_company(db, company_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(company, field, value)
    commit_or_409(db, DUPLICATE)
    db.refresh(company)
    return company
