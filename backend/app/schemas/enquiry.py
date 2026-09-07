from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

EnquiryServiceType = Literal[
    "mobile_recharge",
    "bank_account_assistance",
    "life_insurance_assistance",
]

EnquiryStatus = Literal[
    "new",
    "contacted",
    "resolved",
    "closed",
]


class EnquiryCreate(BaseModel):
    service_type: EnquiryServiceType

    name: str = Field(
        min_length=1,
        max_length=150,
    )

    phone: str = Field(
        min_length=7,
        max_length=30,
    )

    message: str = Field(
        min_length=1,
        max_length=2000,
    )

    preferred_contact_time: str = Field(
        min_length=1,
        max_length=100,
    )

    consent: bool

    # Honeypot anti-spam field. Legitimate customers never see or fill this
    # hidden input; bots that fill it get a success-looking response but no
    # enquiry is created.
    website: str | None = Field(default=None, max_length=255)


class EnquiryResponse(BaseModel):
    id: int
    service_type: EnquiryServiceType
    customer_id: int | None
    name: str
    phone: str
    message: str
    preferred_contact_time: str
    consent_at: datetime
    status: EnquiryStatus
    assigned_staff_id: int | None
    internal_notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }


class EnquiryStaffUpdate(BaseModel):
    status: EnquiryStatus | None = None
    assigned_staff_id: int | None = None
    internal_notes: str | None = Field(
        default=None,
        max_length=5000,
    )
