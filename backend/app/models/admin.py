from sqlalchemy import String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.types import CreatedAt, Timestamp, UuidPk


class Admin(Base):
    __tablename__ = "admins"

    id: Mapped[UuidPk]
    full_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(150), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    last_login_at: Mapped[Timestamp | None]
    created_at: Mapped[CreatedAt]
