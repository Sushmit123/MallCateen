"""Create the database, its tables and the seed data.

    python -m scripts.init_db            create whatever is missing (safe to run again)
    python -m scripts.init_db --reset    DELETE all canteen tables first, then create and seed again
"""

import argparse
import sys

import psycopg
from psycopg import sql
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import Admin, CanteenSettings, MenuItem, User
from scripts.demo_data import seed_demo
from scripts.menu_data import MENU


def create_database() -> None:
    try:
        connection = psycopg.connect(host=settings.db_host, port=settings.db_port, user=settings.db_user,
                                     password=settings.db_password, dbname="postgres", autocommit=True)
    except psycopg.OperationalError as error:
        sys.exit(f"\nCould not connect to PostgreSQL.\nCheck DB_HOST, DB_PORT, DB_USER and DB_PASSWORD in backend/.env\n\n{error}")
    with connection:
        exists = connection.execute("SELECT 1 FROM pg_database WHERE datname = %s", (settings.db_name,)).fetchone()
        if not exists:
            connection.execute(sql.SQL("CREATE DATABASE {} ENCODING 'UTF8' TEMPLATE template0").format(
                sql.Identifier(settings.db_name)))
            print(f"Created database {settings.db_name}")


def seed(db: Session) -> None:
    if db.get(CanteenSettings, 1) is None:
        db.add(CanteenSettings(id=1, canteen_name="Mall Bites Canteen",
                               closed_message="Taking a quick chai break, back in 15 mins! ☕🍪"))
    if db.scalar(select(Admin.id).limit(1)) is None:
        if not settings.seed_admin_password:
            sys.exit("Set SEED_ADMIN_PASSWORD in backend/.env first")
        db.add(Admin(full_name=settings.seed_admin_name, email=settings.seed_admin_email.lower(),
                     password_hash=hash_password(settings.seed_admin_password)))
        print(f"Admin   : {settings.seed_admin_email}")
    if db.scalar(select(MenuItem.id).limit(1)) is None:
        db.add_all(
            MenuItem(name=name, description=text, category=category, price=price, prep_time_mins=prep,
                     sugar_customizable=sugar, icon_key=icon)
            for name, text, category, price, prep, sugar, icon in MENU
        )
        db.flush()
        print(f"Menu    : {len(MENU)} items")
    if settings.seed_demo_data and db.scalar(select(User.id).limit(1)) is None:
        if not settings.seed_khata_password:
            sys.exit("Set SEED_KHATA_PASSWORD in backend/.env first")
        seed_demo(db)
        print("Demo    : companies, customers, orders and Khata ledger")
        print("Khata   : company 'TechCorp', access name 'TC-204'")
    db.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Create and seed the canteen database")
    parser.add_argument("--reset", action="store_true", help="delete all canteen tables first")
    reset = parser.parse_args().reset

    create_database()
    if reset:
        Base.metadata.drop_all(engine)
        print("Dropped old tables")
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    print("Database is ready")


if __name__ == "__main__":
    main()
