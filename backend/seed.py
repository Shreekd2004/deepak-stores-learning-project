from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.database import SessionLocal
from app.models.category import Category
from app.models.product import Product
from app.models.user import User


def seed():
    db: Session = SessionLocal()

    # Check if admin exists
    admin = db.query(User).filter(User.email == "admin@deepakstores.com").first()
    if not admin:
        admin = User(
            email="admin@deepakstores.com",
            password_hash=hash_password("admin123"),
            full_name="Deepak Admin",
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.flush()

    # Create Categories
    cat_print = db.query(Category).filter(Category.slug == "printing").first()
    if not cat_print:
        cat_print = Category(
            name="Printing Services",
            slug="printing",
            description="High quality printing",
            is_active=True,
        )
        db.add(cat_print)

    cat_stat = db.query(Category).filter(Category.slug == "stationery").first()
    if not cat_stat:
        cat_stat = Category(
            name="Stationery",
            slug="stationery",
            description="Office and school supplies",
            is_active=True,
        )
        db.add(cat_stat)

    db.commit()

    # Create Products
    prod1 = db.query(Product).filter(Product.sku == "A4-PRINT-BW").first()
    if not prod1:
        prod1 = Product(
            category_id=cat_print.id,
            name="A4 B&W Print",
            slug="a4-bw-print",
            description="A4 Black and White Print",
            sku="A4-PRINT-BW",
            price=200,  # 2.00 INR
            stock_quantity=10000,
            is_active=True,
        )
        db.add(prod1)

    prod2 = db.query(Product).filter(Product.sku == "PEN-BLUE-01").first()
    if not prod2:
        prod2 = Product(
            category_id=cat_stat.id,
            name="Blue Ballpoint Pen",
            slug="blue-ballpoint-pen",
            description="Standard blue pen",
            sku="PEN-BLUE-01",
            price=1000,  # 10.00 INR
            stock_quantity=500,
            is_active=True,
        )
        db.add(prod2)

    db.commit()
    print("Seed complete.")


if __name__ == "__main__":
    seed()
