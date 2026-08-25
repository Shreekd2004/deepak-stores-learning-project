import pytest

from app.models.category import Category
from app.models.product import Product


def test_list_products(client, db_session, category):
    product = Product(
        category_id=category.id,
        name="Test Notebook",
        slug="test-notebook",
        description="Test product",
        sku="TEST-NOTE-001",
        price=100,
        stock_quantity=20,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()

    response = client.get("/api/v1/products")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["name"] == "Test Notebook"


def test_get_product(client, db_session, category):
    product = Product(
        category_id=category.id,
        name="Test Pen",
        slug="test-pen",
        description="Test product",
        sku="TEST-PEN-001",
        price=20,
        stock_quantity=50,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)

    response = client.get(f"/api/v1/products/{product.id}")

    assert response.status_code == 200
    assert response.json()["name"] == "Test Pen"


def test_get_product_by_slug(client, db_session, category):
    product = Product(
        category_id=category.id,
        name="Test Pencil",
        slug="test-pencil",
        description="Test product",
        sku="TEST-PENCIL-001",
        price=10,
        stock_quantity=100,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()

    response = client.get("/api/v1/products/slug/test-pencil")

    assert response.status_code == 200
    assert response.json()["slug"] == "test-pencil"


def test_get_product_not_found(client):
    response = client.get("/api/v1/products/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Product not found"


def test_search_products(client, db_session, category):
    product = Product(
        category_id=category.id,
        name="Special Notebook",
        slug="special-notebook",
        description="Search test",
        sku="SEARCH-NOTE-001",
        price=100,
        stock_quantity=20,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()

    response = client.get("/api/v1/products?search=notebook")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["name"] == "Special Notebook"


def test_inactive_product_is_not_returned(client, db_session, category):
    product = Product(
        category_id=category.id,
        name="Deleted Product",
        slug="deleted-product",
        description="Inactive product",
        sku="DELETED-001",
        price=100,
        stock_quantity=10,
        is_active=False,
    )

    db_session.add(product)
    db_session.commit()

    response = client.get("/api/v1/products")

    assert response.status_code == 200
    assert response.json()["total"] == 0


@pytest.fixture
def category(db_session):
    return db_session.query(Category).first()


def test_create_product_as_admin(admin_client, category):
    response = admin_client.post(
        "/api/v1/products",
        json={
            "category_id": category.id,
            "name": "Test Admin Product",
            "slug": "test-admin-product",
            "description": "Created by admin",
            "sku": "ADMIN-PRODUCT-001",
            "price": 50,
            "stock_quantity": 25,
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Test Admin Product"
    assert data["slug"] == "test-admin-product"
    assert data["sku"] == "ADMIN-PRODUCT-001"
    assert data["price"] == 50
    assert data["stock_quantity"] == 25
    assert data["is_active"] is True


def test_create_product_as_customer(customer_client, category):
    response = customer_client.post(
        "/api/v1/products",
        json={
            "category_id": category.id,
            "name": "Customer Product",
            "slug": "customer-product",
            "description": "Should not be created",
            "sku": "CUSTOMER-PRODUCT-001",
            "price": 50,
            "stock_quantity": 25,
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_create_product_duplicate_sku(admin_client, category, db_session):
    existing_product = Product(
        category_id=category.id,
        name="Existing Product",
        slug="existing-product",
        description="Existing product",
        sku="DUPLICATE-SKU-001",
        price=100,
        stock_quantity=10,
        is_active=True,
    )

    db_session.add(existing_product)
    db_session.commit()

    response = admin_client.post(
        "/api/v1/products",
        json={
            "category_id": category.id,
            "name": "Another Product",
            "slug": "another-product",
            "description": "Duplicate SKU test",
            "sku": "DUPLICATE-SKU-001",
            "price": 50,
            "stock_quantity": 20,
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Product SKU already exists"


def test_create_product_duplicate_slug(admin_client, category, db_session):
    existing_product = Product(
        category_id=category.id,
        name="Existing Product",
        slug="duplicate-slug",
        description="Existing product",
        sku="EXISTING-SKU-001",
        price=100,
        stock_quantity=10,
        is_active=True,
    )

    db_session.add(existing_product)
    db_session.commit()

    response = admin_client.post(
        "/api/v1/products",
        json={
            "category_id": category.id,
            "name": "Another Product",
            "slug": "duplicate-slug",
            "description": "Duplicate slug test",
            "sku": "ANOTHER-SKU-001",
            "price": 50,
            "stock_quantity": 20,
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Product slug already exists"


def test_update_product_as_admin(admin_client, category, db_session):
    product = Product(
        category_id=category.id,
        name="Product Before Update",
        slug="product-before-update",
        description="Before update",
        sku="UPDATE-TEST-001",
        price=100,
        stock_quantity=20,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)

    response = admin_client.patch(
        f"/api/v1/products/{product.id}",
        json={
            "price": 150,
            "stock_quantity": 50,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == product.id
    assert data["price"] == 150
    assert data["stock_quantity"] == 50
    assert data["name"] == "Product Before Update"


def test_delete_product_as_admin(admin_client, category, db_session):
    product = Product(
        category_id=category.id,
        name="Product To Delete",
        slug="product-to-delete",
        description="Delete test",
        sku="DELETE-TEST-001",
        price=100,
        stock_quantity=20,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)

    response = admin_client.delete(
        f"/api/v1/products/{product.id}",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == product.id
    assert data["is_active"] is False

    get_response = admin_client.get(
        f"/api/v1/products/{product.id}",
    )

    assert get_response.status_code == 404


def test_update_product_as_customer(customer_client, category, db_session):
    product = Product(
        category_id=category.id,
        name="Protected Product",
        slug="protected-product",
        description="Customer update test",
        sku="PROTECTED-001",
        price=100,
        stock_quantity=20,
        is_active=True,
    )

    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)

    response = customer_client.patch(
        f"/api/v1/products/{product.id}",
        json={
            "price": 200,
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"
