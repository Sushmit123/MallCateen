from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.models import Admin, User

bearer = HTTPBearer(auto_error=False, description="Paste the access_token returned by a login endpoint")

DbSession = Annotated[Session, Depends(get_db)]


def _identity(credentials: HTTPAuthorizationCredentials | None, role: str) -> UUID:
    unauthorized = HTTPException(
        status.HTTP_401_UNAUTHORIZED, "Please log in again", headers={"WWW-Authenticate": "Bearer"}
    )
    if credentials is None:
        raise unauthorized
    try:
        payload = decode_token(credentials.credentials)
        subject = UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise unauthorized
    if payload.get("role") != role:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have access to this area")
    return subject


Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]


def get_current_admin(db: DbSession, credentials: Credentials) -> Admin:
    admin = db.get(Admin, _identity(credentials, "admin"))
    if admin is None or not admin.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Admin account is not active")
    return admin


def get_current_user(db: DbSession, credentials: Credentials) -> User:
    user = db.get(User, _identity(credentials, "user"))
    if user is None or user.is_blocked:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "This account is blocked or no longer exists")
    return user


CurrentAdmin = Annotated[Admin, Depends(get_current_admin)]
CurrentUser = Annotated[User, Depends(get_current_user)]
