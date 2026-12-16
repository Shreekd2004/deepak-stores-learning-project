import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


def normalize_email(value: str) -> str:
    if not isinstance(value, str):
        raise ValueError("Enter a valid email address")
    email = value.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("Enter a valid email address")
    return email


def normalize_phone(value: str | None) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Enter a valid phone number")

    phone = re.sub(r"[\s().-]", "", value)
    if phone.startswith("00"):
        phone = f"+{phone[2:]}"
    if phone.isdigit() and len(phone) == 10:
        phone = f"+91{phone}"
    elif phone.isdigit() and len(phone) == 11 and phone.startswith("0"):
        phone = f"+91{phone[1:]}"

    if not re.fullmatch(r"\+[1-9]\d{7,14}", phone):
        raise ValueError(
            "Enter a 10-digit Indian number or an international number "
            "with country code"
        )
    return phone


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


class EmailAddressRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return normalize_email(value)


class RegisterRequest(EmailAddressRequest):
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=150)
    phone: str = Field(min_length=10, max_length=20)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        full_name = value.strip()
        if not full_name:
            raise ValueError("Full name is required")
        return full_name

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        normalized = normalize_phone(value)
        assert normalized is not None
        return normalized


class LoginRequest(EmailAddressRequest):
    password: str = Field(min_length=8, max_length=128)


class ForgotPasswordRequest(EmailAddressRequest):
    pass


class ResendVerificationRequest(EmailAddressRequest):
    pass


class VerifyEmailRequest(EmailAddressRequest):
    otp: str = Field(pattern=r"^\d{6}$")


class VerifyPasswordResetOTPRequest(EmailAddressRequest):
    otp: str = Field(pattern=r"^\d{6}$")


class PasswordResetTokenResponse(BaseModel):
    reset_token: str


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=1)
    password: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    phone: str | None
    role: str
    is_active: bool
    email_verified_at: datetime | None
    created_at: datetime
    updated_at: datetime


class AdminUserCreate(EmailAddressRequest):
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    role: str = Field(pattern="^(staff|admin)$")

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        return normalize_phone(value)


class AdminUserUpdate(BaseModel):
    email: str | None = Field(default=None, min_length=5, max_length=255)
    full_name: str | None = Field(default=None, min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    role: str | None = Field(default=None, pattern="^(staff|admin)$")
    is_active: bool | None = None

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, value: str | None) -> str | None:
        return normalize_email(value) if value is not None else None

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        return normalize_phone(value)


class AdminUserListResponse(BaseModel):
    items: list[UserResponse]
    page: int
    page_size: int
    total: int
    total_pages: int
