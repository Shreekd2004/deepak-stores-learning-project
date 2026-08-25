from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import (
    get_optional_current_user,
    require_staff,
)
from app.db.database import get_db
from app.models.user import User
from app.schemas.service import (
    ServiceRequestCreate,
    ServiceRequestResponse,
    ServiceRequestStaffUpdate,
    ServiceResponse,
)
from app.services.service_service import (
    create_service_request,
    get_active_services,
    get_customer_service_requests,
    get_service_by_id,
    update_service_request_by_staff,
)

router = APIRouter(
    prefix="/services",
    tags=["Services"],
)


@router.get(
    "",
    response_model=list[ServiceResponse],
)
def get_services_endpoint(
    db: Session = Depends(get_db),
):
    return get_active_services(db=db)


@router.post(
    "/requests",
    response_model=ServiceRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_service_request_endpoint(
    request_data: ServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    try:
        return create_service_request(
            db=db,
            request_data=request_data,
            customer=current_user,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.get(
    "/requests",
    response_model=list[ServiceRequestResponse],
)
def get_service_requests_endpoint(
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authentication required",
        )

    return get_customer_service_requests(
        db=db,
        customer_id=current_user.id,
    )


@router.patch(
    "/requests/{request_id}",
    response_model=ServiceRequestResponse,
)
def update_service_request_endpoint(
    request_id: int,
    update_data: ServiceRequestStaffUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    try:
        service_request = update_service_request_by_staff(
            db=db,
            request_id=request_id,
            update_data=update_data,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error

    if service_request is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service request not found",
        )

    return service_request


@router.get(
    "/{service_id}",
    response_model=ServiceResponse,
)
def get_service_endpoint(
    service_id: int,
    db: Session = Depends(get_db),
):
    service = get_service_by_id(
        db=db,
        service_id=service_id,
    )

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    return service
