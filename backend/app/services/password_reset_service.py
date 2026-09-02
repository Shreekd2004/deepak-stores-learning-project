import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.schemas.auth import ForgotPasswordRequest, ResetPasswordRequest

TOKEN_EXPIRY_HOURS = 1


def create_password_reset_token(
    db: Session,
    user: User,
) -> PasswordResetToken:
    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(UTC).replace(tzinfo=None) + timedelta(
        hours=TOKEN_EXPIRY_HOURS
    )

    reset_token = PasswordResetToken(
        user_id=user.id,
        token=token,
        expires_at=expires_at,
    )

    db.add(reset_token)
    db.commit()
    db.refresh(reset_token)

    return reset_token


def get_valid_reset_token(
    db: Session,
    token: str,
) -> PasswordResetToken | None:
    reset_token = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token == token,
            PasswordResetToken.used == False,  # noqa: E712
            PasswordResetToken.expires_at > datetime.now(UTC).replace(tzinfo=None),
        )
    )
    return reset_token


def request_password_reset(
    db: Session,
    request_data: ForgotPasswordRequest,
) -> None:
    user = db.scalar(
        select(User).where(
            User.email == request_data.email,
            User.is_active,
        )
    )

    if user is None:
        return

    create_password_reset_token(db=db, user=user)


def reset_password(
    db: Session,
    request_data: ResetPasswordRequest,
) -> bool:
    reset_token = get_valid_reset_token(db=db, token=request_data.token)

    if reset_token is None:
        return False

    user = db.scalar(
        select(User).where(
            User.id == reset_token.user_id,
            User.is_active,
        )
    )

    if user is None:
        return False

    user.password_hash = hash_password(request_data.password)
    reset_token.used = True

    db.commit()

    return True
