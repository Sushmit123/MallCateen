"""Tests run against a separate "<DB_NAME>_test" database, never against your real data."""

import os

from dotenv import dotenv_values

from pathlib import Path

env_file = dotenv_values(Path(__file__).resolve().parents[1] / ".env")
os.environ["DB_NAME"] = (os.getenv("DB_NAME") or env_file.get("DB_NAME") or "canteen") + "_test"
os.environ.update(SEED_ADMIN_EMAIL="admin@test.example", SEED_ADMIN_PASSWORD="Admin@123",
                  SEED_KHATA_PASSWORD="Chai@123", SEED_DEMO_DATA="true", OTP_DEV_MODE="true")

import pytest
from fastapi.testclient import TestClient

from app.core.database import Base, SessionLocal, engine
from app.main import app
from scripts import init_db


@pytest.fixture(scope="session", autouse=True)
def database():
    assert engine.url.database.endswith("_test")
    init_db.create_database()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        init_db.seed(db)
    yield
    engine.dispose()


@pytest.fixture(scope="session")
def client():
    return TestClient(app)


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="session")
def admin(client):
    r = client.post("/api/auth/admin/login", json={"email": "Admin@test.example", "password": "Admin@123"})
    assert r.status_code == 200, r.text
    return bearer(r.json()["access_token"])


@pytest.fixture(scope="session")
def rahul(client):
    r = client.post("/api/auth/khata/login",
                    json={"company_name": "TechCorp", "access_name": "tc-204", "password": "Chai@123"})
    assert r.status_code == 200, r.text
    return bearer(r.json()["access_token"])


@pytest.fixture(scope="session")
def menu(client):
    return {m["name"]: m for m in client.get("/api/menu").json()}
