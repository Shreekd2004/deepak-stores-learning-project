from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.user import User
from app.schemas.product import (
    InventoryAdjustmentRequest,
    InventoryAdjustmentResponse,
    ProductCreate,
    ProductImageUploadResponse,
    ProductListResponse,
    ProductResponse,
    ProductUpdate,
)
from app.services.product_service import (
    adjust_inventory,
    create_product,
    delete_product,
    delete_product_image,
    get_product,
    get_product_by_slug,
    get_product_image,
    get_products,
    reorder_product_images,
    save_product_image,
    update_product,
)
from app.storage.local import LocalStorage

storage = LocalStorage()

router = APIRouter(
    prefix="/products",
    tags=["Products"],
)


@router.post(
    "",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_product_endpoint(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    try:
        return create_product(db, product_data, actor_id=current_user.id)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error


@router.get(
    "",
    response_model=ProductListResponse,
)
def get_products_endpoint(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    category_id: int | None = Query(default=None, ge=1),
    search: str | None = None,
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    include_inactive: bool = Query(default=False),
    low_stock: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    return get_products(
        db=db,
        page=page,
        page_size=page_size,
        category_id=category_id,
        search=search,
        min_price=min_price,
        max_price=max_price,
        include_inactive=include_inactive,
        low_stock=low_stock,
    )


@router.get("/slug/{slug}", response_model=ProductResponse)
def read_product_by_slug(
    slug: str,
    db: Session = Depends(get_db),
):
    product = get_product_by_slug(db, slug)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    return product


@router.get(
    "/{product_id}",
    response_model=ProductResponse,
)
def get_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    return product


@router.patch(
    "/{product_id}",
    response_model=ProductResponse,
)
def update_product_endpoint(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    try:
        product = update_product(
            db=db,
            product_id=product_id,
            product_data=product_data,
            actor_id=current_user.id,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error),
        ) from error

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    return product


@router.delete(
    "/{product_id}",
    response_model=ProductResponse,
)
def delete_product_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = delete_product(
        db=db,
        product_id=product_id,
        actor_id=current_user.id,
    )

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    return product


@router.post(
    "/{product_id}/adjust-stock",
    response_model=InventoryAdjustmentResponse,
    dependencies=[Depends(require_admin)],
)
def adjust_stock_endpoint(
    product_id: int,
    adjustment: InventoryAdjustmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = adjust_inventory(
        db=db,
        product_id=product_id,
        adjustment=adjustment,
        adjusted_by=current_user.id,
    )

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    return InventoryAdjustmentResponse(
        product_id=product.id,
        previous_stock=product.stock_quantity - adjustment.quantity_change,
        new_stock=product.stock_quantity,
        quantity_change=adjustment.quantity_change,
        reason=adjustment.reason,
        adjusted_by=current_user.id,
    )


@router.post(
    "/{product_id}/images",
    response_model=ProductImageUploadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    try:
        image = save_product_image(db, product, file, current_user.id)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error

    return ProductImageUploadResponse(
        id=image.id,
        product_id=image.product_id,
        storage_key=image.storage_key,
        original_filename=image.original_filename,
        content_type=image.content_type,
        size_bytes=image.size_bytes,
        sort_order=image.sort_order,
    )


@router.delete(
    "/{product_id}/images/{image_id}",
    response_model=ProductImageUploadResponse,
    dependencies=[Depends(require_admin)],
)
def delete_product_image_endpoint(
    product_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    image = delete_product_image(db, image_id)

    if image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found",
        )

    if image.product_id != product_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image does not belong to this product",
        )

    return ProductImageUploadResponse(
        id=image.id,
        product_id=image.product_id,
        storage_key=image.storage_key,
        original_filename=image.original_filename,
        content_type=image.content_type,
        size_bytes=image.size_bytes,
        sort_order=image.sort_order,
    )


@router.patch(
    "/{product_id}/images/reorder",
    response_model=list[ProductImageUploadResponse],
    dependencies=[Depends(require_admin)],
)
def reorder_product_images_endpoint(
    product_id: int,
    image_ids: list[int],
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    images = reorder_product_images(db, product_id, image_ids)

    return [
        ProductImageUploadResponse(
            id=img.id,
            product_id=img.product_id,
            storage_key=img.storage_key,
            original_filename=img.original_filename,
            content_type=img.content_type,
            size_bytes=img.size_bytes,
            sort_order=img.sort_order,
        )
        for img in images
    ]


@router.get(
    "/{product_id}/images/{image_id}/download",
    dependencies=[Depends(require_admin)],
)
def download_product_image(
    product_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    image = get_product_image(db, image_id)

    if image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found",
        )

    if image.product_id != product_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image does not belong to this product",
        )

    file_path = storage.get_path(image.storage_key)

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found",
        )

    return FileResponse(
        path=file_path,
        media_type=image.content_type,
        filename=image.original_filename,
    )


@router.get(
    "/{product_id}/images/{image_id}/public",
)
def download_product_image_public(
    product_id: int,
    image_id: int,
    db: Session = Depends(get_db),
):
    product = get_product(db, product_id)

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    if not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    image = get_product_image(db, image_id)

    if image is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found",
        )

    if image.product_id != product_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image does not belong to this product",
        )

    file_path = storage.get_path(image.storage_key)

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found",
        )

    return FileResponse(
        path=file_path,
        media_type=image.content_type,
        filename=image.original_filename,
    )
