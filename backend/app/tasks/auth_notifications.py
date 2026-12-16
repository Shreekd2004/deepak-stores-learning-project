import logging

from celery.exceptions import MaxRetriesExceededError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.email_otp import EmailOTP
from app.models.notification import NotificationAudit
from app.services.email_service import send_email
from app.services.otp_service import (
    EMAIL_VERIFICATION_PURPOSE,
    PASSWORD_RESET_PURPOSE,
)
from app.worker import celery_app

logger = logging.getLogger(__name__)


def queue_auth_otp(otp_id: int, code: str) -> None:
    try:
        send_auth_otp.delay(otp_id, code)
    except Exception:
        logger.exception("Unable to queue authentication OTP %s", otp_id)
        send_auth_otp(otp_id, code)


@celery_app.task(bind=True, name="send_auth_otp", max_retries=3)
def send_auth_otp(self, otp_id: int, code: str):
    db: Session = SessionLocal()
    challenge = None

    try:
        challenge = db.scalar(select(EmailOTP).where(EmailOTP.id == otp_id))
        if challenge is None or challenge.consumed_at is not None:
            return {"status": "skipped", "otp_id": otp_id}

        if challenge.purpose == EMAIL_VERIFICATION_PURPOSE:
            subject = "Verify your Deepak Stores account"
            action = "verify your email address"
            event_type = "auth_email_verification_otp"
        elif challenge.purpose == PASSWORD_RESET_PURPOSE:
            subject = "Your Deepak Stores password-reset OTP"
            action = "reset your password"
            event_type = "auth_password_reset_otp"
        else:
            logger.error("Authentication OTP %s has an unknown purpose", otp_id)
            return {"status": "skipped", "otp_id": otp_id}

        recipient = challenge.user.email
        body = (
            f"Hello {challenge.user.full_name},\n\n"
            f"Your OTP to {action} is {code}.\n\n"
            "This OTP expires in 10 minutes. Do not share it with anyone.\n"
            "If you did not request this, you can ignore this email.\n\n"
            "Deepak Stores"
        )

        send_email(recipient=recipient, subject=subject, body=body)
        db.add(
            NotificationAudit(
                recipient=recipient,
                channel="email",
                event_type=event_type,
                status="sent",
            )
        )
        db.commit()
        return {"status": "sent", "otp_id": otp_id}

    except Exception as error:
        db.rollback()
        logger.exception("Failed to send authentication OTP %s", otp_id)

        try:
            if challenge is not None:
                db.add(
                    NotificationAudit(
                        recipient=challenge.user.email,
                        channel="email",
                        event_type=f"auth_{challenge.purpose}_otp",
                        status="failed",
                        error_message=str(error)[:1000],
                    )
                )
                db.commit()
        except Exception:
            db.rollback()

        try:
            raise self.retry(exc=error, countdown=2**self.request.retries)
        except MaxRetriesExceededError:
            return {"status": "failed", "otp_id": otp_id}

    finally:
        db.close()
