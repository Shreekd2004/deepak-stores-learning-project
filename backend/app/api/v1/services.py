from datetime import UTC, datetime

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import (
    get_optional_current_user,
    require_admin,
    require_staff,
)
from app.core.logging import get_logger
from app.core.rate_limit import limiter
from app.db.database import get_db
from app.models.user import User
from app.schemas.service import (
    ServiceCreate,
    ServiceRequestCreate,
    ServiceRequestResponse,
    ServiceRequestStaffResponse,
    ServiceRequestStaffUpdate,
    ServiceResponse,
    ServiceUpdate,
    UploadResponse,
)
from app.services.service_service import (
    create_service,
    create_service_request,
    delete_service,
    get_active_service_by_id,
    get_active_services,
    get_all_service_requests,
    get_all_services,
    get_customer_service_requests,
    get_service_by_slug,
    get_service_request,
    get_upload_for_request,
    update_service,
    update_service_request_by_staff,
)
from app.services.upload_service import save_upload, storage

logger = get_logger(__name__)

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
@limiter.limit("30 per hour")
def create_service_request_endpoint(
    request: Request,
    request_data: ServiceRequestCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    # Honeypot check: bots fill the hidden "website" field. Pretend success
    # without storing anything so bots cannot tell they were filtered.
    if request_data.website:
        logger.info("honeypot_service_request_discarded")
        now = datetime.now(UTC)
        return ServiceRequestResponse(
            id=0,
            service_id=request_data.service_id,
            customer_id=None,
            customer_name=request_data.customer_name,
            phone=request_data.phone,
            email=request_data.email,
            requirements=request_data.requirements,
            service_details=request_data.service_details,
            status="submitted",
            quoted_amount=None,
            desired_completion_time=request_data.desired_completion_time,
            created_at=now,
            updated_at=now,
        )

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


@router.get(
    "/requests/admin/all",
    response_model=list[ServiceRequestStaffResponse],
)
def get_all_service_requests_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    return get_all_service_requests(db)


@router.patch(
    "/requests/{request_id}",
    response_model=ServiceRequestStaffResponse,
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
            actor_id=current_user.id,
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


# Admin Service CRUD
@router.post(
    "",
    response_model=ServiceResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_service_endpoint(
    service_data: ServiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    try:
        return create_service(
            db=db, service_data=service_data, actor_id=current_user.id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error


@router.get(
    "/admin/all",
    response_model=list[ServiceResponse],
    dependencies=[Depends(require_admin)],
)
def get_all_services_endpoint(
    db: Session = Depends(get_db),
):
    return get_all_services(db=db)


@router.patch(
    "/{service_id}",
    response_model=ServiceResponse,
)
def update_service_endpoint(
    service_id: int,
    service_data: ServiceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    try:
        service = update_service(
            db=db,
            service_id=service_id,
            service_data=service_data,
            actor_id=current_user.id,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    return service


@router.delete(
    "/{service_id}",
    response_model=ServiceResponse,
)
def delete_service_endpoint(
    service_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    service = delete_service(db=db, service_id=service_id, actor_id=current_user.id)

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    return service


@router.get(
    "/{service_identifier}",
    response_model=ServiceResponse,
)
def get_service_endpoint(
    service_identifier: str,
    db: Session = Depends(get_db),
):
    if service_identifier.isdigit():
        service = get_active_service_by_id(
            db=db,
            service_id=int(service_identifier),
        )
    else:
        service = get_service_by_slug(
            db=db,
            slug=service_identifier,
        )

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found",
        )

    return service


@router.post(
    "/requests/{request_id}/uploads",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("60 per hour")
def upload_service_request_file(
    request: Request,
    request_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    service_request = get_service_request(
        db=db,
        request_id=request_id,
    )

    if service_request is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service request not found",
        )

    if current_user is not None:
        if current_user.role not in (
            "admin",
            "staff",
        ):
            if service_request.customer_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You cannot upload files to this service request",
                )
    elif service_request.customer_id is not None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authentication required for this service request",
        )

    try:
        return save_upload(
            db=db,
            service_request=service_request,
            upload_file=file,
            uploaded_by=(current_user.id if current_user is not None else None),
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.get(
    "/requests/{request_id}/uploads/{upload_id}/download",
)
def download_service_request_upload(
    request_id: int,
    upload_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    service_request = get_service_request(
        db=db,
        request_id=request_id,
    )

    if service_request is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service request not found",
        )

    upload = get_upload_for_request(
        db=db,
        request_id=request_id,
        upload_id=upload_id,
    )

    if upload is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload not found",
        )

    is_staff = current_user is not None and current_user.role in (
        "admin",
        "staff",
    )
    is_owner = (
        current_user is not None and service_request.customer_id == current_user.id
    )

    if not is_staff:
        if current_user is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Authentication required",
            )

        if not is_owner:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access this file",
            )

    file_path = storage.get_path(upload.storage_key)

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found",
        )

    return FileResponse(
        path=file_path,
        media_type=upload.content_type,
        filename=upload.original_filename,
    )
