from app.db.database import SessionLocal
from app.models.category import Category

db = SessionLocal()

try:
    category = Category(
        name="Stationery",
        slug="stationery",
        description="Books, notebooks, pens and other stationery products.",
    )

    db.add(category)
    db.commit()
    db.refresh(category)

    print("Category created successfully!")
    print("ID:", category.id)
    print("Name:", category.name)

finally:
    db.close()
