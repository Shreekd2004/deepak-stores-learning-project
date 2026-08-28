from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.service import Service
from app.models.service_request import ServiceRequest
from app.models.upload import Upload
from app.models.user import User
from app.schemas.service import (
    ServiceRequestCreate,
    ServiceRequestStaffUpdate,
    validate_service_details,
)
from app.tasks.service_request_notifications import (
    send_service_request_notification,
)

SERVICE_REQUEST_STATUSES = {
    "submitted",
    "reviewing",
    "quoted",
    "approved",
    "in_progress",
    "completed",
    "cancelled",
}


def get_active_services(
    db: Session,
) -> list[Service]:
    return list(
        db.scalars(
            select(Service).where(Service.is_active).order_by(Service.name)
        ).all()
    )


def get_service_by_id(
    db: Session,
    service_id: int,
) -> Service | None:
    return db.scalar(
        select(Service).where(
            Service.id == service_id,
            Service.is_active,
        )
    )


def get_service_by_slug(
    db: Session,
    slug: str,
) -> Service | None:
    return db.scalar(
        select(Service).where(
            Service.slug == slug,
            Service.is_active,
        )
    )


def create_service_request(
    db: Session,
    request_data: ServiceRequestCreate,
    customer: User | None = None,
) -> ServiceRequest:
    service = get_service_by_id(
        db=db,
        service_id=request_data.service_id,
    )

    if service is None:
        raise ValueError("Service not found")

    service_details = validate_service_details(
        flow_type=service.flow_type,
        details=request_data.service_details,
    )

    service_request = ServiceRequest(
        service_id=service.id,
        customer_id=customer.id if customer else None,
        customer_name=request_data.customer_name,
        phone=request_data.phone,
        email=request_data.email,
        requirements=request_data.requirements,
        service_details=service_details,
        status="submitted",
        desired_completion_time=request_data.desired_completion_time,
    )

    db.add(service_request)
    db.commit()
    db.refresh(service_request)

    send_service_request_notification.delay(service_request.id)

    return service_request


def get_customer_service_requests(
    db: Session,
    customer_id: int,
) -> list[ServiceRequest]:
    return list(
        db.scalars(
            select(ServiceRequest)
            .where(ServiceRequest.customer_id == customer_id)
            .order_by(ServiceRequest.created_at.desc())
        ).all()
    )


def get_service_request(
    db: Session,
    request_id: int,
) -> ServiceRequest | None:
    return db.scalar(
        select(ServiceRequest).where(
            ServiceRequest.id == request_id,
        )
    )


def get_upload_for_request(
    db: Session,
    request_id: int,
    upload_id: int,
) -> Upload | None:
    return db.scalar(
        select(Upload).where(
            Upload.id == upload_id,
            Upload.service_request_id == request_id,
        )
    )


def update_service_request_by_staff(
    db: Session,
    request_id: int,
    update_data: ServiceRequestStaffUpdate,
) -> ServiceRequest | None:
    service_request = get_service_request(
        db=db,
        request_id=request_id,
    )

    if service_request is None:
        return None

    if (
        update_data.status is not None
        and update_data.status not in SERVICE_REQUEST_STATUSES
    ):
        raise ValueError(
            f"Invalid status '{update_data.status}'. "
            f"Allowed: {sorted(SERVICE_REQUEST_STATUSES)}"
        )

    if update_data.status is not None:
        service_request.status = update_data.status

    if update_data.quoted_amount is not None:
        service_request.quoted_amount = update_data.quoted_amount

    if update_data.staff_notes is not None:
        service_request.staff_notes = update_data.staff_notes

    db.commit()
    db.refresh(service_request)

    return service_request


def get_all_service_requests(
    db: Session,
) -> list[ServiceRequest]:
    return list(
        db.scalars(
            select(ServiceRequest).order_by(ServiceRequest.created_at.desc())
        ).all()
    )
