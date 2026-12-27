from uuid import UUID

from pydantic import BaseModel

from app.schemas.common import Mobile, Name, OrmModel
from app.schemas.user import UserOut


class KhataLogin(BaseModel):
    company_name: str
    access_name: str
    password: str
    remember: bool = False


class AdminLogin(BaseModel):
    email: str
    password: str
    remember: bool = False


class OtpRequest(BaseModel):
    mobile_number: Mobile


class OtpSent(BaseModel):
    message: str
    is_new_user: bool
    dev_otp: str | None = None


class OtpVerify(BaseModel):
    mobile_number: Mobile
    otp: str
    full_name: Name | None = None
    remember: bool = True


class AdminOut(OrmModel):
    id: UUID
    full_name: str
    email: str


class UserToken(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class AdminToken(BaseModel):
    access_token: str
    token_type: str = "bearer"
    admin: AdminOut
