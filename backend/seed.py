from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.database import SessionLocal
from app.models.category import Category
from app.models.product import Product
from app.models.service import Service
from app.models.user import User


def seed(db: Session | None = None) -> None:
    owns_session = db is None

    if db is None:
        db = SessionLocal()

    try:
        # ------------------------------------------------------------------
        # Admin
        # ------------------------------------------------------------------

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

        # ------------------------------------------------------------------
        # Categories
        # ------------------------------------------------------------------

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

        db.flush()

        # ------------------------------------------------------------------
        # Services
        # ------------------------------------------------------------------

        services = [
            Service(
                name="Printing",
                slug="printing",
                flow_type="printing",
                description="Print documents in black and white or colour.",
                instructions=(
                    "Provide your document, paper size, colour mode, "
                    "single/double-sided preference, number of copies, "
                    "and finishing requirements."
                ),
                starting_price=2,
                is_active=True,
            ),
            Service(
                name="T-shirt Customisation",
                slug="tshirt-customisation",
                flow_type="tshirt",
                description="Customise T-shirts with your artwork or design.",
                instructions=(
                    "Provide the T-shirt colour, size, quantity, "
                    "print placement, and artwork."
                ),
                starting_price=None,
                is_active=True,
            ),
            Service(
                name="Binding",
                slug="binding",
                flow_type="binding",
                description=(
                    "Bind your documents for a clean and professional finish."
                ),
                instructions=(
                    "Provide the binding type, page count, number of copies, "
                    "cover preference, and document."
                ),
                starting_price=None,
                is_active=True,
            ),
            Service(
                name="Photocopying",
                slug="photocopying",
                flow_type="photocopying",
                description=("Photocopy documents in black and white or colour."),
                instructions=(
                    "Provide the paper size, colour mode, single/double-sided "
                    "preference, number of copies, and whether you are "
                    "bringing the originals."
                ),
                starting_price=2,
                is_active=True,
            ),
        ]

        for service in services:
            existing_service = (
                db.query(Service).filter(Service.slug == service.slug).first()
            )

            if not existing_service:
                db.add(service)

        db.flush()

        # ------------------------------------------------------------------
        # Products
        # ------------------------------------------------------------------

        prod1 = db.query(Product).filter(Product.sku == "A4-PRINT-BW").first()

        if not prod1:
            prod1 = Product(
                category_id=cat_print.id,
                name="A4 B&W Print",
                slug="a4-bw-print",
                description="A4 Black and White Print",
                sku="A4-PRINT-BW",
                price=200,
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
                price=1000,
                stock_quantity=500,
                is_active=True,
            )

            db.add(prod2)

        # Additional products for demo
        more_products = [
            Product(
                category_id=cat_print.id,
                name="A4 Colour Print",
                slug="a4-colour-print",
                description="A4 Colour Print on premium paper",
                sku="A4-PRINT-COLOUR",
                price=500,
                stock_quantity=5000,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="A4 Notebook",
                slug="a4-notebook",
                description="100-page ruled A4 notebook",
                sku="NB-A4-100",
                price=5000,
                stock_quantity=200,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Stapler",
                slug="stapler",
                description="Standard office stapler",
                sku="STAPLER-01",
                price=15000,
                stock_quantity=50,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Sticky Notes",
                slug="sticky-notes",
                description="75mm x 75mm sticky notes, 100 sheets",
                sku="STICKY-75",
                price=3000,
                stock_quantity=300,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Highlighter Set",
                slug="highlighter-set",
                description="Pack of 5 fluorescent highlighters",
                sku="HIGH-5",
                price=25000,
                stock_quantity=100,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Pencil Box",
                slug="pencil-box",
                description="12 HB pencils in a box",
                sku="PENCIL-12",
                price=8000,
                stock_quantity=150,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Eraser Pack",
                slug="eraser-pack",
                description="Pack of 10 erasers",
                sku="ERASER-10",
                price=15000,
                stock_quantity=200,
                is_active=True,
            ),
            Product(
                category_id=cat_stat.id,
                name="Ruler 30cm",
                slug="ruler-30cm",
                description="30cm plastic ruler",
                sku="RULER-30",
                price=2000,
                stock_quantity=250,
                is_active=True,
            ),
        ]

        for prod in more_products:
            existing = db.query(Product).filter(Product.sku == prod.sku).first()
            if not existing:
                db.add(prod)

        db.commit()

        print("Seed complete.")

    except Exception:
        db.rollback()
        raise

    finally:
        if owns_session:
            db.close()


if __name__ == "__main__":
    seed()
