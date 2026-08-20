from app.db.database import SessionLocal
from app.schemas.product import ProductCreate
from app.services.product_service import create_product


db = SessionLocal()

try:
    product_data = ProductCreate(
        category_id=1,
        name="A4 Notebook",
        slug="a4-notebook",
        description="200 page notebook",
        sku="NOTE-A4-001",
        price=5000,
        stock_quantity=25,
    )

    product = create_product(db, product_data)

    print("Product created successfully!")
    print("ID:", product.id)
    print("Name:", product.name)
    print("Price:", product.price)
    print("Stock:", product.stock_quantity)

finally:
    db.close()
