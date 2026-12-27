from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select

from app.core.deps import CurrentAdmin, DbSession
from app.core.security import hash_password
from app.models import Company, User
from app.schemas.user import CustomerStats, UserAdminUpdate, UserCreate, UserOut, UserPage
from app.services.db_errors import commit_or_409

router = APIRouter(prefix="/users", tags=["Customers"])

DUPLICATE = "This mobile number or access name is already in use"


@router.get("/stats", response_model=CustomerStats, summary="Customer totals (admin)")
def customer_stats(_: CurrentAdmin, db: DbSession):
    total, khata, single, blocked = db.execute(
        select(
            func.count(),
            func.count().filter(User.user_type == "KHATA", User.is_blocked.is_(False)),
            func.count().filter(User.user_type == "SINGLE"),
            func.count().filter(User.is_blocked.is_(True)),
        ).select_from(User)
    ).one()
    partners = db.scalar(select(func.count()).select_from(Company).where(Company.status == "ACTIVE"))
    return CustomerStats(
        total_users=total, partner_companies=partners, khata_users=khata, single_users=single, blocked=blocked
    )


@router.get("", response_model=UserPage, summary="Search customers (admin)")
def list_users(
    _: CurrentAdmin,
    db: DbSession,
    search: str = "",
    user_type: Literal["SINGLE", "KHATA"] | None = None,
    blocked: bool | None = None,
    company_id: UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
):
    query = select(User).outerjoin(Company, User.company_id == Company.id)
    if user_type:
        query = query.where(User.user_type == user_type)
    if blocked is not None:
        query = query.where(User.is_blocked == blocked)
    if company_id:
        query = query.where(User.company_id == company_id)
    if term := search.strip():
        conditions = [
            User.full_name.icontains(term, autoescape=True),
            User.access_name.icontains(term, autoescape=True),
            Company.company_name.icontains(term, autoescape=True),
        ]
        if digits := term.replace(" ", ""):
            conditions.append(User.mobile_number.contains(digits, autoescape=True))
        query = query.where(or_(*conditions))
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    users = db.scalars(query.order_by(User.full_name, User.id).limit(limit)).unique().all()
    return UserPage(total=total, items=users)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED, summary="Add a customer (admin)")
def create_user(data: UserCreate, _: CurrentAdmin, db: DbSession):
    if data.company_id and db.get(Company, data.company_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company not found")
    user = User(**data.model_dump(exclude={"password"}))
    if data.password:
        user.password_hash = hash_password(data.password)
    db.add(user)
    commit_or_409(db, DUPLICATE)
    db.refresh(user)
    return user


@router.patch("/{user_id}", response_model=UserOut, summary="Edit, block or reset a customer (admin)")
def update_user(user_id: UUID, data: UserAdminUpdate, _: CurrentAdmin, db: DbSession):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Customer not found")
    changes = data.model_dump(exclude_unset=True)
    if "password" in changes:
        user.password_hash = hash_password(changes.pop("password"))
    if user.user_type == "KHATA" and "access_name" in changes and not changes["access_name"]:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Khata users need an access name")
    for field, value in changes.items():
        setattr(user, field, value)
    commit_or_409(db, DUPLICATE)
    return user
