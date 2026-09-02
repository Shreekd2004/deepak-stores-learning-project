from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import require_staff
from app.db.database import get_db
from app.models.notification import NotificationAudit
from app.schemas.notification import NotificationAuditResponse

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"],
)


@router.get(
    "/admin/all",
    response_model=list[NotificationAuditResponse],
    dependencies=[Depends(require_staff)],
)
def get_all_notifications_endpoint(
    db: Session = Depends(get_db),
):
    statement = select(NotificationAudit).order_by(NotificationAudit.created_at.desc())
    return list(db.scalars(statement).all())
