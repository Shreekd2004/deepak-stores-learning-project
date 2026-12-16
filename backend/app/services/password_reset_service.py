import hashlib
import secrets
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.core.time import utc_now
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    ResetPasswordRequest,
    VerifyPasswordResetOTPRequest,
)
from app.services.otp_service import (
    PASSWORD_RESET_PURPOSE,
    consume_email_otp,
    invalidate_user_otps,
    issue_email_otp,
)
from app.tasks.auth_notifications import queue_auth_otp


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def invalidate_password_reset_tokens(db: Session, *, user_id: int) -> None:
    db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user_id,
            PasswordResetToken.used == False,  # noqa: E712
        )
        .values(used=True)
    )


def create_password_reset_token(db: Session, *, user: User) -> str:
    raw_token = secrets.token_urlsafe(32)
    now = utc_now()

    invalidate_password_reset_tokens(db, user_id=user.id)
    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_reset_token(raw_token),
        expires_at=now
        + timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES),
    )
    db.add(reset_token)
    db.commit()
    db.refresh(reset_token)
    return raw_token


def get_valid_reset_token(
    db: Session,
    token: str,
    *,
    for_update: bool = False,
) -> PasswordResetToken | None:
    statement = select(PasswordResetToken).where(
        PasswordResetToken.token_hash == hash_reset_token(token),
        PasswordResetToken.used == False,  # noqa: E712
        PasswordResetToken.expires_at > utc_now(),
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def request_password_reset(
    db: Session,
    request_data: ForgotPasswordRequest,
) -> None:
    user = db.scalar(
        select(User).where(
            User.email == request_data.email,
            User.is_active,
            User.email_verified_at.is_not(None),
        )
    )
    if user is None:
        return

    challenge, code = issue_email_otp(
        db,
        user=user,
        purpose=PASSWORD_RESET_PURPOSE,
    )
    if challenge is None or code is None:
        return

    invalidate_password_reset_tokens(db, user_id=user.id)
    db.commit()
    queue_auth_otp(challenge.id, code)


def verify_password_reset_otp(
    db: Session,
    request_data: VerifyPasswordResetOTPRequest,
) -> str | None:
    user = db.scalar(
        select(User).where(
            User.email == request_data.email,
            User.is_active,
            User.email_verified_at.is_not(None),
        )
    )
    if user is None:
        return None

    if not consume_email_otp(
        db,
        user=user,
        purpose=PASSWORD_RESET_PURPOSE,
        code=request_data.otp,
    ):
        return None

    return create_password_reset_token(db, user=user)


def reset_password(db: Session, request_data: ResetPasswordRequest) -> bool:
    # Row locking makes token consumption and the password update one atomic
    # transaction, preventing two concurrent requests from using one token.
    reset_token = get_valid_reset_token(
        db,
        request_data.token,
        for_update=True,
    )
    if reset_token is None:
        return False

    user = db.scalar(
        select(User)
        .where(
            User.id == reset_token.user_id,
            User.is_active,
        )
        .with_for_update()
    )
    if user is None:
        return False

    user.password_hash = hash_password(request_data.password)
    user.auth_version += 1
    reset_token.used = True
    invalidate_password_reset_tokens(db, user_id=user.id)
    invalidate_user_otps(db, user_id=user.id, purpose=PASSWORD_RESET_PURPOSE)
    db.commit()
    return True
