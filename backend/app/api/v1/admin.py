from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import require_staff
from app.db.database import get_db
from app.models.audit_log import AuditLog
from app.models.enquiry import Enquiry
from app.models.order import Order
from app.models.product import Product
from app.models.service_request import ServiceRequest
from app.models.user import User
from app.schemas.admin import (
    AuditLogListResponse,
    AuditLogResponse,
    DashboardStatsResponse,
)

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
)


@router.get(
    "/dashboard",
    response_model=DashboardStatsResponse,
)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    pending_orders = (
        db.scalar(
            select(func.count())
            .select_from(Order)
            .where(Order.status == "pending_confirmation")
        )
        or 0
    )

    pending_service_requests = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(ServiceRequest.status == "submitted")
        )
        or 0
    )

    new_enquiries = (
        db.scalar(
            select(func.count()).select_from(Enquiry).where(Enquiry.status == "new")
        )
        or 0
    )

    low_stock_products = (
        db.scalar(
            select(func.count())
            .select_from(Product)
            .where(
                Product.is_active,
                Product.stock_quantity <= settings.LOW_STOCK_THRESHOLD,
            )
        )
        or 0
    )

    return DashboardStatsResponse(
        pending_orders=pending_orders,
        pending_service_requests=pending_service_requests,
        new_enquiries=new_enquiries,
        low_stock_products=low_stock_products,
        low_stock_threshold=settings.LOW_STOCK_THRESHOLD,
    )


@router.get(
    "/audit-logs",
    response_model=AuditLogListResponse,
)
def get_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    total = db.scalar(select(func.count()).select_from(AuditLog)) or 0

    statement = (
        select(AuditLog)
        .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    items = [
        AuditLogResponse.model_validate(audit_log)
        for audit_log in db.scalars(statement).all()
    ]

    return AuditLogListResponse(
        items=items,
        page=page,
        page_size=page_size,
        total=total,
    )
