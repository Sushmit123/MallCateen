from fastapi import APIRouter

from app.core.deps import CurrentAdmin, DbSession
from app.schemas.settings import SettingsOut, SettingsUpdate
from app.services import settings_service

router = APIRouter(prefix="/settings", tags=["Kitchen settings"])


@router.get("", response_model=SettingsOut, summary="Canteen status and hours (public)")
def get_settings(db: DbSession):
    return settings_service.describe(settings_service.get_settings_row(db))


@router.patch("", response_model=SettingsOut, summary="Open / close the canteen, message and hours (admin)")
def update_settings(data: SettingsUpdate, _: CurrentAdmin, db: DbSession):
    row = settings_service.get_settings_row(db)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return settings_service.describe(row)
