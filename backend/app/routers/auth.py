from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, or_, select

from app.core.deps import CurrentAdmin, DbSession
from app.core.security import create_token, verify_password
from app.models import Admin, Company, User
from app.schemas.auth import AdminLogin, AdminOut, AdminToken, KhataLogin, OtpRequest, OtpSent, OtpVerify, UserToken
from app.services import otp_service
from app.services.db_errors import commit_or_409

router = APIRouter(prefix="/auth", tags=["Auth"])


def ensure_not_blocked(user: User) -> None:
    if user.is_blocked:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account is blocked. Please contact the canteen")


@router.post("/otp/request", response_model=OtpSent, summary="Single user login, step 1: send an OTP")
def request_otp(data: OtpRequest, db: DbSession):
    exists = db.scalar(select(User.id).where(User.mobile_number == data.mobile_number)) is not None
    code = otp_service.issue(data.mobile_number)
    return OtpSent(message="OTP sent", is_new_user=not exists, dev_otp=otp_service.dev_code(code))


@router.post("/otp/verify", response_model=UserToken, summary="Single user login, step 2: verify (or sign up)")
def verify_otp(data: OtpVerify, db: DbSession):
    user = db.scalar(select(User).where(User.mobile_number == data.mobile_number))
    if user is None and not data.full_name:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Please tell us your name to create your account")
    otp_service.verify(data.mobile_number, data.otp)
    if user is None:
        user = User(user_type="SINGLE", full_name=data.full_name, mobile_number=data.mobile_number)
        db.add(user)
        commit_or_409(db, "This mobile number is already registered")
        db.refresh(user)
    ensure_not_blocked(user)
    return UserToken(access_token=create_token(user.id, "user", data.remember), user=user)


@router.post("/khata/login", response_model=UserToken, summary="Company / Khata login")
def khata_login(data: KhataLogin, db: DbSession):
    company, access = data.company_name.strip().lower(), data.access_name.strip().lower()
    candidates = []
    if len(company) >= 3 and access:
        # "TechCorp" is accepted for "TechCorp Pvt Ltd"; employee ID or full name both work
        candidates = db.scalars(
            select(User)
            .join(Company, User.company_id == Company.id)
            .where(
                User.user_type == "KHATA",
                func.lower(Company.company_name).startswith(company, autoescape=True),
                or_(func.lower(User.access_name) == access, func.lower(User.full_name) == access),
            )
            .limit(5)
        ).all()
    user = next((u for u in candidates if verify_password(data.password, u.password_hash)), None)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Company, access name or password is wrong")
    ensure_not_blocked(user)
    return UserToken(access_token=create_token(user.id, "user", data.remember), user=user)


@router.post("/admin/login", response_model=AdminToken, summary="Admin login")
def admin_login(data: AdminLogin, db: DbSession):
    admin = db.scalar(select(Admin).where(func.lower(Admin.email) == data.email.strip().lower()))
    if admin is None or not admin.is_active or not verify_password(data.password, admin.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email or password is wrong")
    admin.last_login_at = datetime.now(timezone.utc)
    db.commit()
    return AdminToken(access_token=create_token(admin.id, "admin", data.remember), admin=admin)


@router.get("/admin/me", response_model=AdminOut, summary="Current admin")
def admin_me(admin: CurrentAdmin):
    return admin
