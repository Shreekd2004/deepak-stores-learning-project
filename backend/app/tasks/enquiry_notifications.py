import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.enquiry import Enquiry
from app.models.notification import NotificationAudit
from app.worker import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="send_enquiry_notification")
def send_enquiry_notification(enquiry_id: int):
    """
    Create an audit record for an enquiry confirmation notification.

    The notification is idempotent:
    if a successful notification for the same enquiry
    and event already exists, no duplicate audit is created.

    Enquiries only collect a phone number (no email, per the product
    specification's data-minimisation rules), so the simulated channel
    is SMS. A real provider can be connected later behind this task.
    """
    db: Session = SessionLocal()

    try:
        enquiry = db.scalar(select(Enquiry).where(Enquiry.id == enquiry_id))

        if enquiry is None:
            logger.error(
                "Enquiry %s not found for notification",
                enquiry_id,
            )
            return {
                "status": "missing_enquiry",
                "enquiry_id": enquiry_id,
            }

        event_type = "enquiry_submitted"

        existing_audit = db.scalar(
            select(NotificationAudit)
            .where(
                NotificationAudit.enquiry_id == enquiry.id,
                NotificationAudit.event_type == event_type,
                NotificationAudit.channel == "sms",
                NotificationAudit.status == "sent",
            )
            .limit(1)
        )

        if existing_audit is not None:
            logger.info(
                "Enquiry notification already sent for "
                "enquiry #%s; skipping duplicate notification",
                enquiry.id,
            )
            return {
                "status": "already_sent",
                "enquiry_id": enquiry.id,
            }

        recipient = enquiry.phone

        logger.info(
            "Sending enquiry confirmation for #%s to %s",
            enquiry.id,
            recipient,
        )

        # SMS sending will be connected to a real provider later.
        # For now, create an auditable successful notification record.
        audit = NotificationAudit(
            enquiry_id=enquiry.id,
            recipient=recipient,
            channel="sms",
            event_type=event_type,
            status="sent",
            payload=(
                f"Enquiry #{enquiry.id} ({enquiry.service_type}) received successfully."
            ),
        )

        db.add(audit)
        db.commit()

        return {
            "status": "sent",
            "enquiry_id": enquiry.id,
        }

    except Exception as error:
        logger.exception(
            "Failed to process enquiry notification for %s: %s",
            enquiry_id,
            error,
        )

        db.rollback()

        try:
            audit = NotificationAudit(
                enquiry_id=enquiry_id,
                recipient=enquiry.phone if enquiry is not None else "unknown",
                channel="sms",
                event_type="enquiry_submitted",
                status="failed",
                error_message=str(error),
            )

            db.add(audit)
            db.commit()

        except Exception:
            db.rollback()

        return {
            "status": "failed",
            "enquiry_id": enquiry_id,
        }

    finally:
        db.close()
