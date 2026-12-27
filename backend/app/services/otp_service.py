"""One-time passwords for mobile login.

Codes live in memory, which is fine for a single server process. When running several
workers, move `_codes` to Redis. To go live, send the SMS inside `issue()`.
"""

import logging
import secrets
import time
from dataclasses import dataclass
from threading import Lock

from fastapi import HTTPException, status

from app.core.config import settings

logger = logging.getLogger("uvicorn.error")

TTL_SECONDS = 300
RESEND_AFTER_SECONDS = 20
MAX_ATTEMPTS = 5


@dataclass
class _Code:
    value: str
    issued_at: float
    attempts: int = 0


_codes: dict[str, _Code] = {}
_lock = Lock()


def issue(mobile: str) -> str:
    now = time.monotonic()
    with _lock:
        for key in [k for k, c in _codes.items() if now - c.issued_at > TTL_SECONDS]:
            del _codes[key]
        existing = _codes.get(mobile)
        if existing and now - existing.issued_at < RESEND_AFTER_SECONDS:
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Please wait a few seconds before asking again")
        code = f"{secrets.randbelow(1_000_000):06d}"
        _codes[mobile] = _Code(code, now)
    # TODO: call your SMS provider here
    logger.info("OTP for %s is %s", mobile, code)
    return code


def verify(mobile: str, otp: str) -> None:
    """Raises 400 unless the code is right. A correct code can be used only once."""
    with _lock:
        code = _codes.get(mobile)
        if code is None or time.monotonic() - code.issued_at > TTL_SECONDS:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "OTP expired. Please request a new one")
        if code.attempts >= MAX_ATTEMPTS:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Too many wrong tries. Please request a new OTP")
        if not secrets.compare_digest(code.value.encode(), otp.strip().encode()):
            code.attempts += 1
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Wrong OTP. Please check and try again")
        del _codes[mobile]


def dev_code(code: str) -> str | None:
    return code if settings.otp_dev_mode else None
