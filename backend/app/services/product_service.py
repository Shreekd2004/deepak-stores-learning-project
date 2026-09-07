import uuid
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import BASE_DIR, settings
from app.models.product import Product
from app.models.product_image import ProductImage
from app.schemas.product import InventoryAdjustmentRequest, ProductCreate, ProductUpdate
from app.services.audit_service import write_audit_log
from app.storage.local import LocalStorage

storage = LocalStorage()

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

MAX_FILENAME_LENGTH = 255


def adjust_inventory(
    db: Session,
    product_id: int,
    adjustment: InventoryAdjustmentRequest,
    adjusted_by: int,
) -> Product | None:
    product = db.scalar(
        select(Product).where(
            Product.id == product_id,
            Product.is_active,
        )
    )

    if product is None:
        return None

    if product.stock_quantity + adjustment.quantity_change < 0:
        raise ValueError("Insufficient stock for adjustment")

    previous_stock = product.stock_quantity
    product.stock_quantity += adjustment.quantity_change

    write_audit_log(
        db,
        action="inventory_adjustment",
        entity_type="product",
        entity_id=product.id,
        actor_user_id=adjusted_by,
        details={
            "previous_stock": previous_stock,
            "quantity_change": adjustment.quantity_change,
            "new_stock": product.stock_quantity,
            "reason": adjustment.reason,
        },
    )

    db.commit()
    db.refresh(product)

    return product


def create_product(
    db: Session,
    product_data: ProductCreate,
    actor_id: int | None = None,
) -> Product:
    existing_product = db.scalar(
        select(Product).where(
            (Product.slug == product_data.slug) | (Product.sku == product_data.sku)
        )
    )

    if existing_product is not None:
        if existing_product.slug == product_data.slug:
            raise ValueError("Product slug already exists")

        raise ValueError("Product SKU already exists")

    product = Product(
        category_id=product_data.category_id,
        name=product_data.name,
        slug=product_data.slug,
        description=product_data.description,
        sku=product_data.sku,
        price=product_data.price,
        stock_quantity=product_data.stock_quantity,
    )

    db.add(product)
    db.flush()

    write_audit_log(
        db,
        action="create",
        entity_type="product",
        entity_id=product.id,
        actor_user_id=actor_id,
        details={"name": product.name, "sku": product.sku},
    )

    db.commit()
    db.refresh(product)

    return product


def get_products(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    category_id: int | None = None,
    search: str | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    include_inactive: bool = False,
    low_stock: bool = False,
):
    statement = (
        select(Product)
        if include_inactive
        else select(Product).where(Product.is_active)
    )

    # Category filter
    if category_id is not None:
        statement = statement.where(Product.category_id == category_id)

    # Search filter
    if search:
        search_pattern = f"%{search}%"

        statement = statement.where(Product.name.ilike(search_pattern))

    # Minimum price filter
    if min_price is not None:
        statement = statement.where(Product.price >= min_price)

    # Maximum price filter
    if max_price is not None:
        statement = statement.where(Product.price <= max_price)

    # Low-stock filter (threshold comes from settings)
    if low_stock:
        statement = statement.where(
            Product.stock_quantity <= settings.LOW_STOCK_THRESHOLD
        )

    # Count matching products
    count_statement = select(func.count()).select_from(statement.subquery())

    total = db.scalar(count_statement) or 0

    # Pagination
    offset = (page - 1) * page_size

    statement = statement.order_by(Product.id).offset(offset).limit(page_size)

    result = db.execute(statement)

    products = list(result.scalars().all())

    # Calculate total pages
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": products,
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": total_pages,
    }


def get_product(
    db: Session,
    product_id: int,
) -> Product | None:
    statement = select(Product).where(
        Product.id == product_id,
        Product.is_active,
    )

    result = db.execute(statement)

    return result.scalar_one_or_none()


def update_product(
    db: Session,
    product_id: int,
    product_data: ProductUpdate,
    actor_id: int | None = None,
) -> Product | None:
    product = db.scalar(select(Product).where(Product.id == product_id))

    if product is None:
        return None

    update_data = product_data.model_dump(exclude_unset=True)

    # Check duplicate slug
    if "slug" in update_data:
        existing_product = db.scalar(
            select(Product).where(
                Product.slug == update_data["slug"],
                Product.id != product_id,
            )
        )

        if existing_product is not None:
            raise ValueError("Slug already exists")

    # Check duplicate SKU
    if "sku" in update_data:
        existing_product = db.scalar(
            select(Product).where(
                Product.sku == update_data["sku"],
                Product.id != product_id,
            )
        )

        if existing_product is not None:
            raise ValueError("SKU already exists")

    for field, value in update_data.items():
        setattr(product, field, value)

    write_audit_log(
        db,
        action="update",
        entity_type="product",
        entity_id=product.id,
        actor_user_id=actor_id,
        details={"changed_fields": sorted(update_data.keys())},
    )

    db.commit()
    db.refresh(product)

    return product


def delete_product(
    db: Session,
    product_id: int,
    actor_id: int | None = None,
) -> Product | None:
    product = db.scalar(select(Product).where(Product.id == product_id))

    if product is None:
        return None

    product.is_active = False

    write_audit_log(
        db,
        action="delete",
        entity_type="product",
        entity_id=product.id,
        actor_user_id=actor_id,
        details={"name": product.name, "sku": product.sku},
    )

    db.commit()
    db.refresh(product)

    return product


def get_product_by_slug(
    db: Session,
    slug: str,
) -> Product | None:
    statement = select(Product).where(
        Product.slug == slug,
        Product.is_active,
    )

    result = db.execute(statement)

    return result.scalar_one_or_none()


def sanitize_filename(filename: str) -> str:
    filename = Path(filename).name
    filename = "".join(c for c in filename if c.isalnum() or c in "._-")
    filename = filename[:MAX_FILENAME_LENGTH]
    if not filename:
        raise ValueError("Invalid filename")
    return filename


def validate_image_upload(
    filename: str,
    content_type: str,
    size_bytes: int,
) -> str:
    safe_filename = sanitize_filename(filename)

    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ValueError(
            f"Unsupported image type: {content_type}. Allowed: JPEG, PNG, WebP"
        )

    if size_bytes <= 0:
        raise ValueError("Uploaded file is empty")

    if size_bytes > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ValueError("Uploaded file exceeds the maximum allowed size")

    return safe_filename


def generate_image_storage_key(product_id: int, filename: str) -> str:
    safe_filename = sanitize_filename(filename)
    return f"products/{product_id}/{uuid.uuid4().hex}-{safe_filename}"


def save_product_image(
    db: Session,
    product: Product,
    upload_file,
    uploaded_by: int | None,
) -> ProductImage:
    if not upload_file.filename:
        raise ValueError("Filename is required")

    content = upload_file.file.read()
    size_bytes = len(content)

    safe_filename = validate_image_upload(
        filename=upload_file.filename,
        content_type=upload_file.content_type or "application/octet-stream",
        size_bytes=size_bytes,
    )

    storage_key = generate_image_storage_key(product.id, safe_filename)

    temporary_path = BASE_DIR / settings.UPLOAD_DIR / f".tmp-{uuid.uuid4().hex}"

    try:
        temporary_path.parent.mkdir(parents=True, exist_ok=True)
        temporary_path.write_bytes(content)
        storage.save(file_path=temporary_path, storage_key=storage_key)

        # Determine sort_order (next available)
        max_sort = (
            db.scalar(
                select(func.max(ProductImage.sort_order)).where(
                    ProductImage.product_id == product.id
                )
            )
            or -1
        )

        image = ProductImage(
            product_id=product.id,
            storage_key=storage_key,
            original_filename=safe_filename,
            content_type=upload_file.content_type or "image/jpeg",
            size_bytes=size_bytes,
            sort_order=max_sort + 1,
        )

        db.add(image)
        db.commit()
        db.refresh(image)

        return image

    except Exception:
        storage.delete(storage_key)
        raise

    finally:
        if temporary_path.exists():
            temporary_path.unlink()


def delete_product_image(
    db: Session,
    image_id: int,
) -> ProductImage | None:
    image = db.scalar(select(ProductImage).where(ProductImage.id == image_id))
    if image is None:
        return None

    storage.delete(image.storage_key)
    db.delete(image)
    db.commit()
    return image


def get_product_image(
    db: Session,
    image_id: int,
) -> ProductImage | None:
    return db.scalar(select(ProductImage).where(ProductImage.id == image_id))


def reorder_product_images(
    db: Session,
    product_id: int,
    image_ids: list[int],
) -> list[ProductImage]:
    images = db.scalars(
        select(ProductImage).where(
            ProductImage.product_id == product_id,
            ProductImage.id.in_(image_ids),
        )
    ).all()

    images = list(images)

    image_map = {img.id: img for img in images}
    for idx, img_id in enumerate(image_ids):
        if img_id in image_map:
            image_map[img_id].sort_order = idx

    db.commit()
    for img in images:
        db.refresh(img)
    return images
