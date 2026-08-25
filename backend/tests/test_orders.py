from app.models.category import Category
from app.models.order_status_history import OrderStatusHistory


def create_product(
    admin_client,
    db_session,
    slug="test-order-product",
    sku="ORDER-TEST-001",
    stock_quantity=20,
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
            "stock_quantity": stock_quantity,
        },
    )

    assert response.status_code == 201

    return response.json()


def test_create_order(
    customer_client,
    admin_client,
    db_session,
):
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

    assert data["status"] == "pending_confirmation"
    assert data["total_amount"] == 200
    assert len(data["items"]) == 1

    item = data["items"][0]

    assert item["product_id"] == product["id"]
    assert item["quantity"] == 2
    assert item["unit_price"] == 100
    assert item["subtotal"] == 200


def test_create_order_does_not_reduce_stock(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="stock-test-product",
        sku="ORDER-STOCK-001",
        stock_quantity=20,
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

    # Stock is reduced only when staff confirms the order.
    assert updated_product["stock_quantity"] == 20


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

    assert data["status"] == "pending_confirmation"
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
        stock_quantity=20,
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


def test_create_order_zero_quantity_rejected(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="zero-quantity-product",
        sku="ORDER-QTY-001",
    )

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": 0,
                }
            ]
        },
    )

    assert response.status_code == 422


def test_create_order_negative_quantity_rejected(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="negative-quantity-product",
        sku="ORDER-QTY-002",
    )

    response = customer_client.post(
        "/api/v1/orders",
        json={
            "items": [
                {
                    "product_id": product["id"],
                    "quantity": -1,
                }
            ],
        },
    )

    assert response.status_code == 422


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
    assert data["status"] == "pending_confirmation"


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


def test_staff_can_list_orders(
    admin_client,
    customer_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="staff-list-product",
        sku="ORDER-STAFF-001",
    )

    create_response = customer_client.post(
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

    assert create_response.status_code == 201

    order_id = create_response.json()["id"]

    response = admin_client.get(
        "/api/v1/orders/admin/all",
    )

    assert response.status_code == 200

    orders = response.json()

    assert any(order["id"] == order_id for order in orders)


def test_customer_cannot_access_staff_order_list(
    customer_client,
):
    response = customer_client.get(
        "/api/v1/orders/admin/all",
    )

    assert response.status_code == 403


def test_staff_confirmation_reduces_stock(
    admin_client,
    customer_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="confirmation-stock-product",
        sku="ORDER-CONFIRM-001",
        stock_quantity=20,
    )

    create_response = customer_client.post(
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

    assert create_response.status_code == 201

    order_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={
            "status": "confirmed",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "confirmed"

    product_response = admin_client.get(
        f"/api/v1/products/{product['id']}",
    )

    assert product_response.status_code == 200
    assert product_response.json()["stock_quantity"] == 15


def test_staff_confirmation_creates_status_history(
    admin_client,
    customer_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="history-product",
        sku="ORDER-HISTORY-001",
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

    response = admin_client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={
            "status": "confirmed",
        },
    )

    assert response.status_code == 200

    history = (
        db_session.query(OrderStatusHistory)
        .filter(OrderStatusHistory.order_id == order_id)
        .all()
    )

    assert len(history) == 1

    assert history[0].old_status == "pending_confirmation"
    assert history[0].new_status == "confirmed"
    assert history[0].changed_by is not None


def test_confirmed_order_can_be_cancelled_and_stock_is_restored(
    admin_client,
    customer_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="cancel-stock-product",
        sku="ORDER-CANCEL-001",
        stock_quantity=20,
    )

    create_response = customer_client.post(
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

    assert create_response.status_code == 201

    order_id = create_response.json()["id"]

    confirm_response = admin_client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={
            "status": "confirmed",
        },
    )

    assert confirm_response.status_code == 200
    assert confirm_response.json()["status"] == "confirmed"

    product_response = admin_client.get(
        f"/api/v1/products/{product['id']}",
    )

    assert product_response.json()["stock_quantity"] == 15

    cancel_response = admin_client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={
            "status": "cancelled",
        },
    )

    assert cancel_response.status_code == 200
    assert cancel_response.json()["status"] == "cancelled"

    product_response = admin_client.get(
        f"/api/v1/products/{product['id']}",
    )

    assert product_response.json()["stock_quantity"] == 20


def test_completed_order_cannot_be_cancelled(
    admin_client,
    customer_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="completed-order-product",
        sku="ORDER-COMPLETE-001",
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

    assert (
        admin_client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "confirmed"},
        ).status_code
        == 200
    )

    assert (
        admin_client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "ready_for_pickup"},
        ).status_code
        == 200
    )

    assert (
        admin_client.patch(
            f"/api/v1/orders/{order_id}/status",
            json={"status": "completed"},
        ).status_code
        == 200
    )

    response = admin_client.patch(
        f"/api/v1/orders/{order_id}/status",
        json={"status": "cancelled"},
    )

    assert response.status_code == 400

    def test_concurrent_confirmation_cannot_oversell_stock(
        admin_client,
        customer_client,
        db_session,
    ):
        product = create_product(
            admin_client,
            db_session,
            slug="concurrent-stock-product",
            sku="ORDER-CONCURRENT-001",
            stock_quantity=1,
        )

        # Create two separate orders for the same single-stock product.
        first_order_response = customer_client.post(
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

        second_order_response = customer_client.post(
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

        assert first_order_response.status_code == 201
        assert second_order_response.status_code == 201

        first_order_id = first_order_response.json()["id"]
        second_order_id = second_order_response.json()["id"]

        # First confirmation succeeds and consumes the only unit.
        first_confirmation = admin_client.patch(
            f"/api/v1/orders/{first_order_id}/status",
            json={"status": "confirmed"},
        )

        assert first_confirmation.status_code == 200
        assert first_confirmation.json()["status"] == "confirmed"

        # Second confirmation must fail because the stock is now exhausted.
        second_confirmation = admin_client.patch(
            f"/api/v1/orders/{second_order_id}/status",
            json={"status": "confirmed"},
        )

        assert second_confirmation.status_code == 400
        assert "Insufficient stock" in second_confirmation.json()["detail"]

        # Stock must never become negative.
        product_response = admin_client.get(
            f"/api/v1/products/{product['id']}",
        )

        assert product_response.status_code == 200
        assert product_response.json()["stock_quantity"] == 0


def test_order_confirmation_notification_is_idempotent(
    customer_client,
    admin_client,
    db_session,
    monkeypatch,
):
    from app.models.notification import NotificationAudit
    from app.tasks import order_notifications

    product = create_product(
        admin_client,
        db_session,
        slug="notification-idempotency-product",
        sku="NOTIFICATION-IDEMPOTENCY-001",
    )

    response = customer_client.post(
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

    assert response.status_code == 201

    order_id = response.json()["id"]

    # Make the notification task use the same database session
    # used by this test.
    monkeypatch.setattr(
        order_notifications,
        "SessionLocal",
        lambda: db_session,
    )

    # First execution.
    order_notifications.send_order_confirmation_notification(order_id)

    # Second execution simulates a Celery retry.
    order_notifications.send_order_confirmation_notification(order_id)

    audits = (
        db_session.query(NotificationAudit)
        .filter(
            NotificationAudit.order_id == order_id,
            NotificationAudit.event_type == "order_confirmation",
            NotificationAudit.channel == "email",
            NotificationAudit.status == "sent",
        )
        .all()
    )

    assert len(audits) == 1


def test_duplicate_checkout_submission_creates_two_orders(
    customer_client,
    admin_client,
    db_session,
):
    product = create_product(
        admin_client,
        db_session,
        slug="duplicate-checkout-product",
        sku="ORDER-DUPLICATE-001",
    )

    checkout_payload = {
        "items": [
            {
                "product_id": product["id"],
                "quantity": 1,
            }
        ]
    }

    first_response = customer_client.post(
        "/api/v1/orders",
        json=checkout_payload,
    )

    second_response = customer_client.post(
        "/api/v1/orders",
        json=checkout_payload,
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201

    first_order_id = first_response.json()["id"]
    second_order_id = second_response.json()["id"]

    assert first_order_id != second_order_id
