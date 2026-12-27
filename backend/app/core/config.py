from pathlib import Path
from zoneinfo import ZoneInfo

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, env_file_encoding="utf-8", extra="ignore")

    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "mall_bites_canteen"
    db_user: str = "postgres"
    db_password: str

    secret_key: str = Field(min_length=32)
    access_token_expire_minutes: int = 720
    remember_me_expire_days: int = 30

    timezone: str = "Asia/Kolkata"
    cors_origins: str = "http://localhost:5173"
    otp_dev_mode: bool = False

    seed_admin_name: str = "Admin Chief"
    seed_admin_email: str = "admin@mallbites.com"
    seed_admin_password: str = ""
    seed_khata_password: str = ""
    seed_demo_data: bool = True

    def database_url(self, db_name: str | None = None) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=self.db_user,
            password=self.db_password,
            host=self.db_host,
            port=self.db_port,
            database=db_name or self.db_name,
        )

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)


settings = Settings()
