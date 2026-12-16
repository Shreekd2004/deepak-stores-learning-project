import secrets
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.core.time import utc_now
from app.models.email_otp import EmailOTP
from app.models.user import User

EMAIL_VERIFICATION_PURPOSE = "email_verification"
PASSWORD_RESET_PURPOSE = "password_reset"


def generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def issue_email_otp(
    db: Session,
    *,
    user: User,
    purpose: str,
    enforce_cooldown: bool = True,
) -> tuple[EmailOTP | None, str | None]:
    now = utc_now()

    latest = db.scalar(
        select(EmailOTP)
        .where(
            EmailOTP.user_id == user.id,
            EmailOTP.purpose == purpose,
        )
        .order_by(EmailOTP.created_at.desc(), EmailOTP.id.desc())
        .limit(1)
    )

    if enforce_cooldown and latest is not None:
        cooldown_ends = latest.created_at + timedelta(
            seconds=settings.OTP_RESEND_COOLDOWN_SECONDS
        )
        if cooldown_ends > now:
            return None, None

    db.execute(
        update(EmailOTP)
        .where(
            EmailOTP.user_id == user.id,
            EmailOTP.purpose == purpose,
            EmailOTP.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )

    code = generate_otp()
    challenge = EmailOTP(
        user_id=user.id,
        purpose=purpose,
        code_hash=hash_password(code),
        expires_at=now + timedelta(minutes=settings.OTP_EXPIRY_MINUTES),
    )
    db.add(challenge)
    db.flush()

    return challenge, code


def consume_email_otp(
    db: Session,
    *,
    user: User,
    purpose: str,
    code: str,
) -> bool:
    challenge = db.scalar(
        select(EmailOTP)
        .where(
            EmailOTP.user_id == user.id,
            EmailOTP.purpose == purpose,
            EmailOTP.consumed_at.is_(None),
        )
        .order_by(EmailOTP.created_at.desc(), EmailOTP.id.desc())
        .limit(1)
        .with_for_update()
    )

    now = utc_now()
    if (
        challenge is None
        or challenge.expires_at <= now
        or challenge.attempts >= settings.OTP_MAX_ATTEMPTS
    ):
        return False

    if not verify_password(code, challenge.code_hash):
        challenge.attempts += 1
        if challenge.attempts >= settings.OTP_MAX_ATTEMPTS:
            challenge.consumed_at = now
        db.commit()
        return False

    challenge.consumed_at = now
    db.execute(
        update(EmailOTP)
        .where(
            EmailOTP.user_id == user.id,
            EmailOTP.purpose == purpose,
            EmailOTP.id != challenge.id,
            EmailOTP.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )
    db.commit()
    return True


def invalidate_user_otps(db: Session, *, user_id: int, purpose: str) -> None:
    db.execute(
        update(EmailOTP)
        .where(
            EmailOTP.user_id == user_id,
            EmailOTP.purpose == purpose,
            EmailOTP.consumed_at.is_(None),
        )
        .values(consumed_at=utc_now())
    )
