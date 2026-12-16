from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.core.time import utc_now
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    RegisterRequest,
    ResendVerificationRequest,
    VerifyEmailRequest,
)
from app.services.otp_service import (
    EMAIL_VERIFICATION_PURPOSE,
    PASSWORD_RESET_PURPOSE,
    consume_email_otp,
    invalidate_user_otps,
    issue_email_otp,
)
from app.tasks.auth_notifications import queue_auth_otp


def register_user(db: Session, user_data: RegisterRequest) -> User:
    existing_user = db.scalar(select(User).where(User.email == user_data.email))
    if existing_user is not None:
        raise ValueError("Email already registered")

    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        full_name=user_data.full_name,
        phone=user_data.phone,
    )
    db.add(user)
    db.flush()

    challenge, code = issue_email_otp(
        db,
        user=user,
        purpose=EMAIL_VERIFICATION_PURPOSE,
        enforce_cooldown=False,
    )
    db.commit()
    db.refresh(user)

    if challenge is not None and code is not None:
        queue_auth_otp(challenge.id, code)

    return user


def request_email_verification(
    db: Session,
    request_data: ResendVerificationRequest,
) -> None:
    user = db.scalar(
        select(User).where(
            User.email == request_data.email,
            User.is_active,
            User.email_verified_at.is_(None),
        )
    )
    if user is None:
        return

    challenge, code = issue_email_otp(
        db,
        user=user,
        purpose=EMAIL_VERIFICATION_PURPOSE,
    )
    if challenge is None or code is None:
        return

    db.commit()
    queue_auth_otp(challenge.id, code)


def verify_email_address(
    db: Session,
    request_data: VerifyEmailRequest,
) -> User | None:
    user = db.scalar(
        select(User).where(
            User.email == request_data.email,
            User.is_active,
            User.email_verified_at.is_(None),
        )
    )
    if user is None:
        return None

    if not consume_email_otp(
        db,
        user=user,
        purpose=EMAIL_VERIFICATION_PURPOSE,
        code=request_data.otp,
    ):
        return None

    user.email_verified_at = utc_now()
    # Any token issued before verification must not become usable afterwards.
    user.auth_version += 1
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User | None:
    user = db.scalar(
        select(User).where(
            User.email == email,
            User.is_active,
        )
    )
    if user is None or not verify_password(password, user.password_hash):
        return None
    return user


def change_user_password(
    db: Session,
    *,
    user: User,
    request_data: ChangePasswordRequest,
) -> None:
    if not verify_password(request_data.current_password, user.password_hash):
        raise ValueError("Current password is incorrect")
    if request_data.current_password == request_data.new_password:
        raise ValueError("New password must be different from the current password")

    user.password_hash = hash_password(request_data.new_password)
    user.auth_version += 1
    db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used == False,  # noqa: E712
        )
        .values(used=True)
    )
    invalidate_user_otps(db, user_id=user.id, purpose=PASSWORD_RESET_PURPOSE)
    db.commit()
