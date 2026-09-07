from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.service import Service
from app.models.service_request import ServiceRequest
from app.models.upload import Upload
from app.models.user import User
from app.schemas.service import (
    ServiceCreate,
    ServiceRequestCreate,
    ServiceRequestStaffUpdate,
    ServiceUpdate,
    validate_service_details,
)
from app.services.audit_service import write_audit_log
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


def get_all_services(
    db: Session,
) -> list[Service]:
    return list(db.scalars(select(Service).order_by(Service.name)).all())


def get_service_by_id(
    db: Session,
    service_id: int,
) -> Service | None:
    return db.scalar(
        select(Service).where(
            Service.id == service_id,
        )
    )


def get_active_service_by_id(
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
        )
    )


def create_service(
    db: Session,
    service_data: ServiceCreate,
    actor_id: int | None = None,
) -> Service:
    existing = db.scalar(select(Service).where(Service.slug == service_data.slug))
    if existing is not None:
        raise ValueError("Service with this slug already exists")

    service = Service(
        name=service_data.name,
        slug=service_data.slug,
        flow_type=service_data.flow_type,
        description=service_data.description,
        instructions=service_data.instructions,
        starting_price=service_data.starting_price,
        is_active=service_data.is_active,
    )

    db.add(service)
    db.flush()

    write_audit_log(
        db,
        action="create",
        entity_type="service",
        entity_id=service.id,
        actor_user_id=actor_id,
        details={"name": service.name, "slug": service.slug},
    )

    db.commit()
    db.refresh(service)

    return service


def update_service(
    db: Session,
    service_id: int,
    service_data: ServiceUpdate,
    actor_id: int | None = None,
) -> Service | None:
    service = get_service_by_id(db=db, service_id=service_id)

    if service is None:
        return None

    if service_data.name is not None:
        service.name = service_data.name
    if service_data.slug is not None:
        existing = db.scalar(
            select(Service).where(
                Service.slug == service_data.slug,
                Service.id != service_id,
            )
        )
        if existing is not None:
            raise ValueError("Service with this slug already exists")
        service.slug = service_data.slug
    if service_data.flow_type is not None:
        service.flow_type = service_data.flow_type
    if service_data.description is not None:
        service.description = service_data.description
    if service_data.instructions is not None:
        service.instructions = service_data.instructions
    if service_data.starting_price is not None:
        service.starting_price = service_data.starting_price
    if service_data.is_active is not None:
        service.is_active = service_data.is_active

    write_audit_log(
        db,
        action="update",
        entity_type="service",
        entity_id=service.id,
        actor_user_id=actor_id,
        details={"name": service.name, "slug": service.slug},
    )

    db.commit()
    db.refresh(service)

    return service


def delete_service(
    db: Session,
    service_id: int,
    actor_id: int | None = None,
) -> Service | None:
    service = get_service_by_id(db=db, service_id=service_id)

    if service is None:
        return None

    write_audit_log(
        db,
        action="delete",
        entity_type="service",
        entity_id=service.id,
        actor_user_id=actor_id,
        details={"name": service.name, "slug": service.slug},
    )

    db.delete(service)
    db.commit()

    return service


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

    try:
        send_service_request_notification.delay(service_request.id)
    except Exception:
        try:
            send_service_request_notification(service_request.id)
        except Exception:
            pass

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
    actor_id: int | None = None,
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

    write_audit_log(
        db,
        action="service_request_update",
        entity_type="service_request",
        entity_id=service_request.id,
        actor_user_id=actor_id,
        details={
            "changed_fields": [
                field
                for field in ("status", "quoted_amount", "staff_notes")
                if getattr(update_data, field) is not None
            ],
        },
    )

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
