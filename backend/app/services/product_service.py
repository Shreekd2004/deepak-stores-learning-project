from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


def create_product(
    db: Session,
    product_data: ProductCreate,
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
):
    statement = select(Product).where(Product.is_active)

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
) -> Product | None:
    product = get_product(db, product_id)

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

    db.commit()
    db.refresh(product)

    return product


def delete_product(
    db: Session,
    product_id: int,
) -> Product | None:
    product = get_product(db, product_id)

    if product is None:
        return None

    product.is_active = False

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
