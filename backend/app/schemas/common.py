import re
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, PlainSerializer, StringConstraints

MOBILE_PATTERN = re.compile(r"[6-9]\d{9}")


def normalize_mobile(value: str) -> str:
    """Accepts 9876543210, 09876543210 or +91 98765 43210 and stores +919876543210."""
    digits = re.sub(r"[\s\-()]", "", value)
    digits = re.sub(r"^(\+91|91(?=\d{10}$)|0(?=\d{10}$))", "", digits)
    if not MOBILE_PATTERN.fullmatch(digits):
        raise ValueError("Enter a valid 10-digit Indian mobile number")
    return f"+91{digits}"


def check_email(value: str) -> str:
    value = value.lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
        raise ValueError("Enter a valid email address")
    return value


def blank_to_none(value):
    return None if isinstance(value, str) and not value.strip() else value


def check_password(value: str) -> str:
    if len(value.encode()) > 72:
        raise ValueError("Password is too long")
    return value


Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
MoneyIn = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
Mobile = Annotated[str, AfterValidator(normalize_mobile)]
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=150), AfterValidator(check_email)]
Password = Annotated[str, Field(min_length=6), AfterValidator(check_password)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


def optional_text(max_length: int):
    text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=max_length)]
    return Annotated[text | None, BeforeValidator(blank_to_none)]


OptionalEmail = Annotated[Email | None, BeforeValidator(blank_to_none)]


class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Message(BaseModel):
    message: str


def reject_nulls(model: BaseModel, *fields: str) -> None:
    """PATCH bodies: these columns are NOT NULL, so they may be omitted but not sent as null."""
    for field in fields:
        if field in model.model_fields_set and getattr(model, field) is None:
            raise ValueError(f"{field} cannot be empty")
