from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, StrictBool, ValidationError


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


class ServiceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    slug: str = Field(min_length=1, max_length=150)
    flow_type: str = Field(min_length=1, max_length=50)
    description: str | None = Field(default=None, max_length=2000)
    instructions: str | None = Field(default=None, max_length=5000)
    starting_price: int | None = Field(default=None, ge=0)
    is_active: bool = True


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    slug: str | None = Field(default=None, min_length=1, max_length=150)
    flow_type: str | None = Field(default=None, min_length=1, max_length=50)
    description: str | None = Field(default=None, max_length=2000)
    instructions: str | None = Field(default=None, max_length=5000)
    starting_price: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


# ---------------------------------------------------------------------------
# Per-service structured detail schemas.
#
# These are the backend's authoritative validation for the fields listed in
# product-specification.md's "Per-Service Request Fields" table. Frontend
# validation is UX only; this is what actually gets enforced.
# ---------------------------------------------------------------------------


class PrintingDetails(BaseModel):
    document_type: str = Field(min_length=1, max_length=100)
    paper_size: str = Field(min_length=1, max_length=50)
    colour_mode: Literal["colour", "black_and_white"]
    sides: Literal["single", "double"]
    copies: int = Field(gt=0, le=10000)
    finishing: str | None = Field(default=None, max_length=255)


class BindingDetails(BaseModel):
    binding_type: str = Field(min_length=1, max_length=100)
    page_count: int = Field(gt=0, le=100000)
    copies: int = Field(gt=0, le=10000)
    cover_preference: str = Field(min_length=1, max_length=100)


class PhotocopyingDetails(BaseModel):
    paper_size: str = Field(min_length=1, max_length=50)
    colour_mode: Literal["colour", "black_and_white"]
    sides: Literal["single", "double"]
    copies: int = Field(gt=0, le=10000)
    originals_brought_to_shop: StrictBool


class TshirtDetails(BaseModel):
    shirt_colour: str = Field(min_length=1, max_length=50)
    size: str = Field(min_length=1, max_length=20)
    quantity: int = Field(gt=0, le=10000)
    print_placement: str = Field(min_length=1, max_length=100)


# Maps Service.flow_type -> the structured schema that must validate
# service_details for that flow. A flow_type not present here (e.g. the
# "quote" flow_type used in some existing tests) is not required to supply
# service_details at all.
SERVICE_DETAILS_MODELS: dict[str, type[BaseModel]] = {
    "printing": PrintingDetails,
    "binding": BindingDetails,
    "photocopying": PhotocopyingDetails,
    "tshirt": TshirtDetails,
}


def validate_service_details(
    flow_type: str,
    details: dict | None,
) -> dict | None:
    """Validate raw service_details against the schema for this flow_type.

    Raises ValueError (caught by the API layer as a 400) if the flow_type
    requires structured details and they are missing or invalid.
    """
    model_cls = SERVICE_DETAILS_MODELS.get(flow_type)

    if model_cls is None:
        return None

    if details is None:
        raise ValueError(f"service_details is required for the '{flow_type}' service")

    try:
        validated = model_cls(**details)
    except ValidationError as error:
        raise ValueError(f"Invalid service details: {error}") from error

    return validated.model_dump()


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

    service_details: dict | None = None

    desired_completion_time: datetime | None = None

    # Honeypot anti-spam field. See EnquiryCreate.website.
    website: str | None = Field(default=None, max_length=255)


class ServiceRequestResponse(BaseModel):
    """Customer-facing response. Deliberately excludes staff_notes, which
    product-specification.md describes as internal notes customers must not
    see."""

    id: int
    service_id: int
    customer_id: int | None
    customer_name: str
    phone: str
    email: str | None
    requirements: str
    service_details: dict | None
    status: str
    quoted_amount: int | None
    desired_completion_time: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }


class ServiceRequestStaffResponse(ServiceRequestResponse):
    """Staff-facing response. Includes internal staff_notes."""

    staff_notes: str | None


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


class UploadResponse(BaseModel):
    id: int
    original_filename: str
    content_type: str
    size_bytes: int
    checksum: str
    service_request_id: int | None
    created_at: datetime

    model_config = {
        "from_attributes": True,
    }
