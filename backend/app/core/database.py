from collections.abc import Generator

from sqlalchemy import Text, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

engine = create_engine(settings.database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    type_annotation_map = {str: Text}


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as db:
        yield db
