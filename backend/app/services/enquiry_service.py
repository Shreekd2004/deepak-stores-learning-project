from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.enquiry import Enquiry
from app.models.user import User
from app.schemas.enquiry import EnquiryCreate, EnquiryStaffUpdate


def create_enquiry(
    db: Session,
    enquiry_data: EnquiryCreate,
    customer: User | None = None,
) -> Enquiry:
    if not enquiry_data.consent:
        raise ValueError("Consent is required to submit an enquiry")

    enquiry = Enquiry(
        service_type=enquiry_data.service_type,
        customer_id=customer.id if customer is not None else None,
        name=enquiry_data.name,
        phone=enquiry_data.phone,
        message=enquiry_data.message,
        preferred_contact_time=enquiry_data.preferred_contact_time,
        consent_at=datetime.now(UTC).replace(tzinfo=None),
        status="new",
    )

    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)

    return enquiry


def get_enquiry(
    db: Session,
    enquiry_id: int,
) -> Enquiry | None:
    return db.scalar(
        select(Enquiry).where(
            Enquiry.id == enquiry_id,
        )
    )


def get_customer_enquiries(
    db: Session,
    customer_id: int,
) -> list[Enquiry]:
    return list(
        db.scalars(
            select(Enquiry)
            .where(Enquiry.customer_id == customer_id)
            .order_by(Enquiry.created_at.desc())
        ).all()
    )


def get_all_enquiries(
    db: Session,
) -> list[Enquiry]:
    return list(db.scalars(select(Enquiry).order_by(Enquiry.created_at.desc())).all())


def update_enquiry_by_staff(
    db: Session,
    enquiry_id: int,
    update_data: EnquiryStaffUpdate,
) -> Enquiry | None:
    enquiry = get_enquiry(
        db=db,
        enquiry_id=enquiry_id,
    )

    if enquiry is None:
        return None

    if update_data.status is not None:
        enquiry.status = update_data.status

    if update_data.assigned_staff_id is not None:
        staff = db.scalar(
            select(User).where(
                User.id == update_data.assigned_staff_id,
                User.role.in_(("admin", "staff")),
                User.is_active,
            )
        )

        if staff is None:
            raise ValueError("Assigned user must be an active staff member")

        enquiry.assigned_staff_id = staff.id

    if update_data.internal_notes is not None:
        enquiry.internal_notes = update_data.internal_notes

    db.commit()
    db.refresh(enquiry)

    return enquiry
