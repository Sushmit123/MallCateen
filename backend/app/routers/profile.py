from datetime import date

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.core.deps import CurrentUser, DbSession
from app.core.security import hash_password, verify_password
from app.models import Order
from app.schemas.common import Message
from app.schemas.khata import MyStatement
from app.schemas.user import MobileChange, PasswordChange, ProfileUpdate, UserOut
from app.services import clock, khata_service, order_service, otp_service
from app.services.db_errors import commit_or_409

router = APIRouter(prefix="/me", tags=["My profile"])


@router.get("", response_model=UserOut, summary="My profile and preferences")
def get_me(user: CurrentUser):
    return user


@router.patch("", response_model=UserOut, summary="Update my profile and preferences")
def update_me(data: ProfileUpdate, user: CurrentUser, db: DbSession):
    changes = data.model_dump(exclude_unset=True)
    if user.user_type == "KHATA" and "access_name" in changes and not changes["access_name"]:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Access name is needed for Khata login")
    for field, value in changes.items():
        setattr(user, field, value)
    commit_or_409(db, "This access name is already taken")
    return user


@router.post("/mobile", response_model=UserOut, summary="Change my mobile number (needs an OTP sent to the new number)")
def change_mobile(data: MobileChange, user: CurrentUser, db: DbSession):
    otp_service.verify(data.mobile_number, data.otp)
    user.mobile_number = data.mobile_number
    commit_or_409(db, "This mobile number belongs to another account")
    return user


@router.post("/password", response_model=Message, summary="Change my Khata password")
def change_password(data: PasswordChange, user: CurrentUser, db: DbSession):
    if user.user_type != "KHATA":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Mobile accounts log in with an OTP, not a password")
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your current password is wrong")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return Message(message="Password changed")


@router.get("/khata", response_model=MyStatement, summary="My Khata statement")
def my_statement(user: CurrentUser, db: DbSession, from_date: date | None = None, to_date: date | None = None):
    to_date = to_date or clock.today()
    from_date = from_date or to_date.replace(day=1)
    if from_date > to_date:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "From date must be before the to date")
    start, end = clock.bounds(from_date, to_date)
    orders = db.scalars(
        order_service.orders_query()
        .where(
            Order.user_id == user.id,
            Order.payment_mode == "KHATA",
            Order.order_status != "CANCELLED",
            Order.created_at >= start,
            Order.created_at < end,
        )
        .order_by(Order.created_at.desc())
    ).all()
    return MyStatement(
        from_date=from_date,
        to_date=to_date,
        total=sum((o.total_amount for o in orders), khata_service.ZERO),
        used_this_month=khata_service.spent_this_month(db, user.id),
        auto_deduct_limit=user.auto_deduct_limit,
        orders=orders,
    )
