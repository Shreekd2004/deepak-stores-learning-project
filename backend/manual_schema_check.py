from app.schemas.product import ProductCreate

product = ProductCreate(
    category_id=1,
    name="A4 Notebook",
    slug="a4-notebook",
    description="200 page notebook",
    sku="NOTE-A4-001",
    price=5000,
    stock_quantity=25,
)

print(product)
print(product.model_dump())
