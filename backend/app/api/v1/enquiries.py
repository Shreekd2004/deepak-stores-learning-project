from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.dependencies import (
    get_current_user,
    get_optional_current_user,
    require_staff,
)
from app.core.logging import get_logger
from app.core.rate_limit import limiter
from app.db.database import get_db
from app.models.user import User
from app.schemas.enquiry import (
    EnquiryCreate,
    EnquiryResponse,
    EnquiryStaffUpdate,
)
from app.services.enquiry_service import (
    create_enquiry,
    get_all_enquiries,
    get_customer_enquiries,
    update_enquiry_by_staff,
)
from app.tasks.enquiry_notifications import send_enquiry_notification

logger = get_logger(__name__)

router = APIRouter(
    prefix="/enquiries",
    tags=["Enquiries"],
)


@router.post(
    "",
    response_model=EnquiryResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("20 per hour")
def create_enquiry_endpoint(
    request: Request,
    enquiry_data: EnquiryCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    # Honeypot check: bots fill the hidden "website" field. Pretend success
    # without storing anything so bots cannot tell they were filtered.
    if enquiry_data.website:
        logger.info("honeypot_enquiry_discarded")
        now = datetime.now(UTC)
        return EnquiryResponse(
            id=0,
            service_type=enquiry_data.service_type,
            customer_id=None,
            name=enquiry_data.name,
            phone=enquiry_data.phone,
            message=enquiry_data.message,
            preferred_contact_time=enquiry_data.preferred_contact_time,
            consent_at=now,
            status="new",
            assigned_staff_id=None,
            internal_notes=None,
            created_at=now,
            updated_at=now,
        )

    try:
        enquiry = create_enquiry(
            db=db,
            enquiry_data=enquiry_data,
            customer=current_user,
        )

        # Trigger Celery background notification task with direct fallback
        try:
            send_enquiry_notification.delay(enquiry.id)
        except Exception:
            try:
                send_enquiry_notification(enquiry.id)
            except Exception:
                pass

        return enquiry

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.get(
    "",
    response_model=list[EnquiryResponse],
)
def get_enquiries_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_customer_enquiries(
        db=db,
        customer_id=current_user.id,
    )


@router.get(
    "/admin/all",
    response_model=list[EnquiryResponse],
    dependencies=[Depends(require_staff)],
)
def get_all_enquiries_endpoint(
    db: Session = Depends(get_db),
):
    return get_all_enquiries(db=db)


@router.patch(
    "/admin/{enquiry_id}",
    response_model=EnquiryResponse,
    dependencies=[Depends(require_staff)],
)
def update_enquiry_endpoint(
    enquiry_id: int,
    update_data: EnquiryStaffUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        enquiry = update_enquiry_by_staff(
            db=db,
            enquiry_id=enquiry_id,
            update_data=update_data,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error

    if enquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enquiry not found",
        )

    return enquiry
