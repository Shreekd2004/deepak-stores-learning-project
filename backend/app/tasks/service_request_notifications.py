import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.notification import NotificationAudit
from app.models.service_request import ServiceRequest
from app.worker import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="send_service_request_notification")
def send_service_request_notification(service_request_id: int):
    """
    Create an audit record for a service-request notification.

    The notification is idempotent:
    if a successful notification for the same service request
    and event already exists, no duplicate audit is created.
    """
    db: Session = SessionLocal()

    try:
        service_request = db.scalar(
            select(ServiceRequest).where(ServiceRequest.id == service_request_id)
        )

        if service_request is None:
            logger.error(
                "Service request %s not found for notification",
                service_request_id,
            )
            return {
                "status": "missing_request",
                "service_request_id": service_request_id,
            }

        event_type = "service_request_submitted"

        existing_audit = db.scalar(
            select(NotificationAudit)
            .where(
                NotificationAudit.service_request_id == service_request.id,
                NotificationAudit.event_type == event_type,
                NotificationAudit.channel == "email",
                NotificationAudit.status == "sent",
            )
            .limit(1)
        )

        if existing_audit is not None:
            logger.info(
                "Service request notification already sent for "
                "request #%s; skipping duplicate notification",
                service_request.id,
            )
            return {
                "status": "already_sent",
                "service_request_id": service_request.id,
            }

        recipient = service_request.email

        if not recipient:
            logger.warning(
                "Service request %s has no email recipient",
                service_request.id,
            )

            return {
                "status": "missing_recipient",
                "service_request_id": service_request.id,
            }

        logger.info(
            "Sending service request notification for #%s to %s",
            service_request.id,
            recipient,
        )

        # Email sending will be connected to a real provider later.
        # For now, create an auditable successful notification record.
        audit = NotificationAudit(
            service_request_id=service_request.id,
            recipient=recipient,
            channel="email",
            event_type=event_type,
            status="sent",
            payload=(f"Service request #{service_request.id} submitted successfully."),
        )

        db.add(audit)
        db.commit()

        return {
            "status": "sent",
            "service_request_id": service_request.id,
        }

    except Exception as error:
        logger.exception(
            "Failed to process service request notification for %s: %s",
            service_request_id,
            error,
        )

        db.rollback()

        try:
            audit = NotificationAudit(
                service_request_id=service_request_id,
                recipient=(
                    service_request.email if service_request is not None else "unknown"
                ),
                channel="email",
                event_type="service_request_submitted",
                status="failed",
                error_message=str(error),
            )

            db.add(audit)
            db.commit()

        except Exception:
            db.rollback()

        return {
            "status": "failed",
            "service_request_id": service_request_id,
        }

    finally:
        db.close()
