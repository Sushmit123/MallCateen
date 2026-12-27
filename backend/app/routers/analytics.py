from fastapi import APIRouter
from sqlalchemy import func, select

from app.core.deps import CurrentAdmin, DbSession
from app.models import Company, Order, OrderItem
from app.schemas.order import OrderOut
from app.services import analytics_service as stats
from app.services import clock, order_service, pdf_service, settings_service

router = APIRouter(prefix="/analytics", tags=["Dashboard & analytics"])


@router.get("/dashboard", summary="Everything on the admin dashboard (admin)")
def dashboard(_: CurrentAdmin, db: DbSession):
    today = clock.today()
    start, _end = clock.bounds(today, today)
    popular = stats.top_items(db, today, today, limit=1)
    queue = db.scalars(
        order_service.orders_query()
        .where(Order.order_status.in_(("PENDING", "BREWING", "READY")))
        .order_by(Order.created_at.desc())
        .limit(6)
    ).all()
    alerts = db.scalars(
        select(Company).where(Company.current_balance > 0).order_by(Company.current_balance.desc()).limit(3)
    )
    return {
        **stats.totals(db, today, today),
        "khata_outstanding": float(db.scalar(select(func.coalesce(func.sum(Company.current_balance), 0)))),
        "most_popular": popular[0] if popular else None,
        "hourly": stats.hourly_demand(db, today, today),
        "categories": stats.category_breakdown(db, today, today),
        "samosas_today": db.scalar(
            select(func.coalesce(func.sum(OrderItem.quantity), 0))
            .join(Order)
            .where(
                OrderItem.item_name_snapshot.icontains("samosa"),
                Order.created_at >= start,
                Order.order_status != "CANCELLED",
            )
        ),
        "queue": [OrderOut.model_validate(o) for o in queue],
        "khata_alerts": [
            {
                "id": c.id,
                "company_name": c.company_name,
                "balance": float(c.current_balance),
                "credit_limit": float(c.credit_limit),
            }
            for c in alerts
        ],
        "avg_brew_mins": stats.average_brew_minutes(db, today, today),
    }


@router.get("", summary="Chai analytics for a date range (admin)")
def analytics(_: CurrentAdmin, db: DbSession, range: stats.Range = "today"):
    return stats.report(db, range)


@router.get("/report.pdf", summary="Download the analytics report as PDF (admin)")
def analytics_pdf(_: CurrentAdmin, db: DbSession, range: stats.Range = "today"):
    return pdf_service.analytics(settings_service.get_settings_row(db).canteen_name, stats.report(db, range))
