from datetime import datetime

from pydantic import BaseModel, Field


class ServiceResponse(BaseModel):
    id: int
    name: str
    slug: str
    flow_type: str
    description: str | None
    instructions: str | None
    starting_price: int | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }


class ServiceRequestCreate(BaseModel):
    service_id: int = Field(gt=0)

    customer_name: str = Field(
        min_length=1,
        max_length=150,
    )

    phone: str = Field(
        min_length=1,
        max_length=30,
    )

    email: str | None = Field(
        default=None,
        max_length=255,
    )

    requirements: str = Field(
        min_length=1,
    )

    desired_completion_time: datetime | None = None


class ServiceRequestResponse(BaseModel):
    id: int
    service_id: int
    customer_id: int | None
    customer_name: str
    phone: str
    email: str | None
    requirements: str
    status: str
    quoted_amount: int | None
    staff_notes: str | None
    desired_completion_time: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }


class ServiceRequestStatusUpdate(BaseModel):
    status: str = Field(
        min_length=1,
        max_length=50,
    )


class ServiceRequestStaffUpdate(BaseModel):
    status: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    quoted_amount: int | None = Field(
        default=None,
        ge=0,
    )

    staff_notes: str | None = None
