import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.notification import NotificationAudit
from app.models.order import Order
from app.worker import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="send_order_confirmation_notification")
def send_order_confirmation_notification(order_id: int):
    """
    Send an order confirmation notification.

    The notification is idempotent:
    if a successful order-confirmation notification already exists
    for this order, no duplicate notification is created.
    """
    db: Session = SessionLocal()

    try:
        order = db.scalar(select(Order).where(Order.id == order_id))

        if not order:
            logger.error(
                "Order %s not found for notification",
                order_id,
            )
            return

        existing_audit = db.scalar(
            select(NotificationAudit)
            .where(
                NotificationAudit.order_id == order.id,
                NotificationAudit.event_type == "order_confirmation",
                NotificationAudit.channel == "email",
                NotificationAudit.status == "sent",
            )
            .limit(1)
        )

        if existing_audit is not None:
            logger.info(
                "Order confirmation already sent for Order #%s; "
                "skipping duplicate notification",
                order.id,
            )
            return

        recipient = order.user.email if order.user else "customer@example.com"

        logger.info(
            "Sending order confirmation for Order #%s to %s",
            order.id,
            recipient,
        )

        # Simulate sending email notification.
        audit = NotificationAudit(
            order_id=order.id,
            recipient=recipient,
            channel="email",
            event_type="order_confirmation",
            status="sent",
            payload=(f"Order #{order.id} total: ₹{order.total_amount / 100:.2f}"),
        )

        db.add(audit)
        db.commit()

    except Exception as error:
        logger.exception(
            "Failed to process order confirmation notification for Order %s: %s",
            order_id,
            error,
        )

        db.rollback()

        try:
            audit = NotificationAudit(
                order_id=order_id,
                recipient="unknown",
                channel="email",
                event_type="order_confirmation",
                status="failed",
                error_message=str(error),
            )

            db.add(audit)
            db.commit()

        except Exception:
            db.rollback()

    finally:
        db.close()
