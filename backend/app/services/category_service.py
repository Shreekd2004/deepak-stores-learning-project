from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate


def create_category(
    db: Session,
    category_data: CategoryCreate,
) -> Category:
    existing_category = db.scalar(
        select(Category).where(Category.slug == category_data.slug)
    )

    if existing_category is not None:
        raise ValueError("Category slug already exists")

    category = Category(
        name=category_data.name,
        slug=category_data.slug,
        description=category_data.description,
    )

    db.add(category)
    db.commit()
    db.refresh(category)

    return category


def get_category(
    db: Session,
    category_id: int,
) -> Category | None:
    statement = select(Category).where(
        Category.id == category_id,
        Category.is_active,
    )

    result = db.execute(statement)

    return result.scalar_one_or_none()


def get_categories(
    db: Session,
    include_inactive: bool = False,
) -> list[Category]:
    statement = (
        select(Category).order_by(Category.id)
        if include_inactive
        else select(Category).where(Category.is_active).order_by(Category.id)
    )

    result = db.execute(statement)

    return list(result.scalars().all())


def update_category(
    db: Session,
    category_id: int,
    category_data: CategoryUpdate,
) -> Category | None:
    category = db.scalar(select(Category).where(Category.id == category_id))

    if category is None:
        return None

    update_data = category_data.model_dump(exclude_unset=True)

    # Check duplicate slug
    if "slug" in update_data:
        existing_category = db.scalar(
            select(Category).where(
                Category.slug == update_data["slug"],
                Category.id != category_id,
            )
        )

        if existing_category is not None:
            raise ValueError("Category slug already exists")

    for field, value in update_data.items():
        setattr(category, field, value)

    db.commit()
    db.refresh(category)

    return category


def delete_category(
    db: Session,
    category_id: int,
) -> Category | None:
    category = db.scalar(select(Category).where(Category.id == category_id))

    if category is None:
        return None

    category.is_active = False

    db.commit()
    db.refresh(category)

    return category
