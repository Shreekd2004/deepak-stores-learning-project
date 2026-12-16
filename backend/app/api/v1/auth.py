from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_admin
from app.core.rate_limit import (
    get_email_rate_limit_key,
    limiter,
    set_email_rate_limit_key,
)
from app.core.security import create_access_token, hash_password
from app.db.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AdminUserCreate,
    AdminUserListResponse,
    AdminUserUpdate,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    PasswordResetTokenResponse,
    RegisterRequest,
    ResendVerificationRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserResponse,
    VerifyEmailRequest,
    VerifyPasswordResetOTPRequest,
)
from app.services.auth_service import (
    authenticate_user,
    change_user_password,
    register_user,
    request_email_verification,
    verify_email_address,
)
from app.services.password_reset_service import (
    request_password_reset,
    reset_password,
    verify_password_reset_otp,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5 per minute")
def register(
    request: Request,
    user_data: RegisterRequest,
    db: Session = Depends(get_db),
):
    try:
        return register_user(
            db=db,
            user_data=user_data,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error


@router.post(
    "/verify-email",
    response_model=TokenResponse,
)
@limiter.limit("60 per minute")
@limiter.limit("10 per minute", key_func=get_email_rate_limit_key)
def verify_email(
    request: Request,
    request_data: VerifyEmailRequest,
    _rate_limit_key: None = Depends(set_email_rate_limit_key),
    db: Session = Depends(get_db),
):
    user = verify_email_address(db=db, request_data=request_data)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP",
        )

    return {
        "access_token": create_access_token(
            user_id=user.id,
            auth_version=user.auth_version,
        ),
        "token_type": "bearer",
    }


@router.post(
    "/resend-verification",
    status_code=status.HTTP_204_NO_CONTENT,
)
@limiter.limit("30 per hour")
@limiter.limit("3 per hour", key_func=get_email_rate_limit_key)
def resend_verification(
    request: Request,
    request_data: ResendVerificationRequest,
    _rate_limit_key: None = Depends(set_email_rate_limit_key),
    db: Session = Depends(get_db),
):
    request_email_verification(db=db, request_data=request_data)
    return None


@router.post(
    "/login",
    response_model=TokenResponse,
)
@limiter.limit("10 per minute")
def login(
    request: Request,
    login_data: LoginRequest,
    db: Session = Depends(get_db),
):
    user = authenticate_user(
        db=db,
        email=login_data.email,
        password=login_data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if user.email_verified_at is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before signing in",
        )

    access_token = create_access_token(
        user_id=user.id,
        auth_version=user.auth_version,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
)
def logout():
    # Tokens are stateless JWTs, so invalidation happens client-side.
    # This endpoint exists to complete the auth API contract and to give
    # future token revocation (deny-list) a stable entry point.
    return None


@router.get(
    "/me",
    response_model=UserResponse,
)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.post(
    "/change-password",
    status_code=status.HTTP_204_NO_CONTENT,
)
@limiter.limit("5 per hour")
def change_password(
    request: Request,
    request_data: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        change_user_password(
            db=db,
            user=current_user,
            request_data=request_data,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error
    return None


@router.get(
    "/admin-test",
)
def admin_test(
    current_user: User = Depends(require_admin),
):
    return {
        "message": "You are an admin",
        "user_id": current_user.id,
    }


# Admin User Management
@router.get(
    "/admin/users",
    response_model=AdminUserListResponse,
    dependencies=[Depends(require_admin)],
)
def get_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None),
    role: str | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    db: Session = Depends(get_db),
):
    statement = select(User)

    if search:
        search_pattern = f"%{search}%"
        statement = statement.where(
            User.email.ilike(search_pattern) | User.full_name.ilike(search_pattern)
        )

    if role:
        statement = statement.where(User.role == role)

    if is_active is not None:
        statement = statement.where(User.is_active == is_active)

    # Count total
    count_statement = select(func.count()).select_from(statement.subquery())
    total = db.scalar(count_statement) or 0

    # Pagination
    offset = (page - 1) * page_size
    statement = statement.order_by(User.id).offset(offset).limit(page_size)

    result = db.execute(statement)
    users = list(result.scalars().all())

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return AdminUserListResponse(
        items=users,
        page=page,
        page_size=page_size,
        total=total,
        total_pages=total_pages,
    )


@router.post(
    "/admin/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_user(
    user_data: AdminUserCreate,
    db: Session = Depends(get_db),
):
    existing_user = db.scalar(select(User).where(User.email == user_data.email))

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        full_name=user_data.full_name,
        phone=user_data.phone,
        role=user_data.role,
    )

    db.add(user)
    db.commit()
    db.refresh(user)
    request_email_verification(
        db=db,
        request_data=ResendVerificationRequest(email=user.email),
    )

    return user


@router.patch(
    "/admin/users/{user_id}",
    response_model=UserResponse,
)
def update_user(
    user_id: int,
    user_data: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.scalar(select(User).where(User.id == user_id))

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.role == "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer accounts are read-only",
        )

    update_data = user_data.model_dump(exclude_unset=True)

    if user.id == current_user.id:
        if "role" in update_data and update_data["role"] != user.role:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot change your own role",
            )
        if update_data.get("is_active") is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate your own account",
            )

    email_changed = "email" in update_data and update_data["email"] != user.email

    if "email" in update_data:
        existing_user = db.scalar(
            select(User).where(
                User.email == update_data["email"],
                User.id != user_id,
            )
        )
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )

    if "password" in update_data:
        update_data["password_hash"] = hash_password(update_data.pop("password"))

    for field, value in update_data.items():
        setattr(user, field, value)

    if email_changed:
        user.email_verified_at = None
        user.auth_version += 1

    db.commit()
    db.refresh(user)

    if email_changed:
        request_email_verification(
            db=db,
            request_data=ResendVerificationRequest(email=user.email),
        )

    return user


@router.delete(
    "/admin/users/{user_id}",
    response_model=UserResponse,
    dependencies=[Depends(require_admin)],
)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.scalar(select(User).where(User.id == user_id))

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account",
        )

    if user.role == "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer accounts are read-only",
        )

    # Soft delete - deactivate instead of hard delete
    user.is_active = False
    db.commit()
    db.refresh(user)

    return user


@router.post(
    "/forgot-password",
    status_code=status.HTTP_204_NO_CONTENT,
)
@limiter.limit("3 per hour")
def forgot_password(
    request: Request,
    request_data: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    request_password_reset(db=db, request_data=request_data)
    return None


@router.post(
    "/verify-reset-otp",
    response_model=PasswordResetTokenResponse,
)
@limiter.limit("10 per hour")
def verify_reset_otp(
    request: Request,
    request_data: VerifyPasswordResetOTPRequest,
    db: Session = Depends(get_db),
):
    reset_token = verify_password_reset_otp(db=db, request_data=request_data)
    if reset_token is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP",
        )
    return {"reset_token": reset_token}


@router.post(
    "/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
)
@limiter.limit("5 per hour")
def reset_password_endpoint(
    request: Request,
    request_data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    success = reset_password(db=db, request_data=request_data)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )
    return None
