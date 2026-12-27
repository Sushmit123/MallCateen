from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy import text

from app.core.config import settings
from app.core.deps import DbSession
from app.routers import analytics, auth, companies, khata, menu, orders, profile, users
from app.routers import settings as kitchen_settings

app = FastAPI(
    title="Mall Bites Canteen API",
    version="1.0.0",
    description=(
        "Ordering, live kitchen board, Khata book and analytics.\n\n"
        "**To try protected endpoints:** call `/api/auth/admin/login`, `/api/auth/khata/login` or the OTP pair, "
        "copy `access_token`, click **Authorize** and paste it."
    ),
    docs_url="/docs",
    swagger_ui_parameters={"persistAuthorization": True, "docExpansion": "none", "filter": True},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)

for module in (auth, profile, menu, orders, kitchen_settings, khata, companies, users, analytics):
    app.include_router(module.router, prefix="/api")


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/docs")


@app.get("/api/health", tags=["Health"], summary="Is the API and its database up?")
def health(db: DbSession):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
