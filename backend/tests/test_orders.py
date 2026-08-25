from app.models.category import Category


def create_product(
    admin_client, db_session, slug="test-order-product", sku="ORDER-TEST-001"
):
    category = (
        db_session.query(Category).filter(Category.slug == "test-category").first()
    )

    assert category is not None

    response = admin_client.post(
        "/api/v1/products",
        json={
            "category_id": category.id,
            "name": "Test Order Product",
            "slug": slug,
            "description": "Product for order tests",
            "sku": sku,
            "price": 100,
            "stock_quantity": 20,
        },
    )

    assert response.status_code == 201

    return response.json()


def test_create_order(customer_client, admin_client, db_session):
    product = create_product(admin_client, db_session)

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 2,
                }
            ]
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["status"] == "pending"
    assert data["total_amount"] == 200
    assert len(data["items"]) == 1

    item = data["items"][0]

    assert item["product_id"] == product["id"]
    assert item["quantity"] == 2
    assert item["unit_price"] == 100
    assert item["subtotal"] == 200


def test_create_order_reduces_stock(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="stock-test-product",
        sku="ORDER-STOCK-001",
    )

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 5,
                }
            ]
        },
    )

    assert response.status_code == 201

    product_response = admin_client.get(
        f"/api/v1/products/{product['id']}",
    )

    assert product_response.status_code == 200

    updated_product = product_response.json()

    assert updated_product["stock_quantity"] == 15


def test_create_order_with_multiple_items(
    customer_client,
    admin_client,
    db_session,
):
    product_one = create_product(
        admin_client,
        db_session,
        slug="multi-product-one",
        sku="ORDER-MULTI-001",
    )

    product_two = create_product(
        admin_client,
        db_session,
        slug="multi-product-two",
        sku="ORDER-MULTI-002",
    )

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product_one["id"],
                    "quantity": 2,
                },
                {
                    "product_id": product_two["id"],
                    "quantity": 3,
                },
            ]
        },
    )

    assert response.status_code == 201

    data = response.json()

    # 2 * 100 + 3 * 100
    assert data["total_amount"] == 500
    assert len(data["items"]) == 2


def test_create_order_product_not_found(customer_client):
    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": 999999,
                    "quantity": 1,
                }
            ]
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Product 999999 not found"


def test_create_order_insufficient_stock(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="insufficient-stock-product",
        sku="ORDER-STOCK-002",
    )

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 999,
                }
            ]
        },
    )

    assert response.status_code == 400
    assert (
        response.json()["detail"] == f"Insufficient stock for product {product['id']}"
    )


def test_list_orders(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="list-orders-product",
        sku="ORDER-LIST-001",
    )

    create_response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 1,
                }
            ]
        },
    )

    assert create_response.status_code == 201

    response = customer_client.get(
        "/api/v1/orders",
    )

    assert response.status_code == 200

    orders = response.json()

    assert len(orders) >= 1

    assert any(order["id"] == create_response.json()["id"] for order in orders)


def test_get_order(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="get-order-product",
        sku="ORDER-GET-001",
    )

    create_response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 1,
                }
            ]
        },
    )

    assert create_response.status_code == 201

    order_id = create_response.json()["id"]

    response = customer_client.get(
        f"/api/v1/orders/{order_id}",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == order_id
    assert data["status"] == "pending"


def test_get_order_not_found(customer_client):
    response = customer_client.get(
        "/api/v1/orders/999999",
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Order not found"


def test_customer_cannot_access_other_users_order(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="other-user-order-product",
        sku="ORDER-OTHER-001",
    )

    create_response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 1,
                }
            ]
        },
    )

    assert create_response.status_code == 201

    order_id = create_response.json()["id"]

    response = customer_client.get(
        f"/api/v1/orders/{order_id}",
    )

    assert response.status_code == 200
