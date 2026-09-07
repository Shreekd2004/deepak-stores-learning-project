from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.enquiry import Enquiry
from app.models.product import Product
from app.models.service import Service
from app.models.service_request import ServiceRequest


def _create_product(admin_client, **overrides):
    payload = {
        "category_id": 1,
        "name": "Test Product",
        "slug": "test-product",
        "description": "A test product",
        "sku": "SKU-1",
        "price": 1000,
        "stock_quantity": 10,
    }
    payload.update(overrides)

    return admin_client.post("/api/v1/products", json=payload)


def test_dashboard_stats(admin_client, staff_client, db_session):
    low_product = Product(
        category_id=1,
        name="Low Stock",
        slug="low-stock",
        sku="LOW-1",
        price=100,
        stock_quantity=2,
        is_active=True,
    )
    db_session.add(low_product)
    db_session.flush()

    response = staff_client.get("/api/v1/admin/dashboard")

    assert response.status_code == 200

    data = response.json()

    assert data["pending_orders"] == 0
    assert data["pending_service_requests"] == 0
    assert data["new_enquiries"] == 0
    assert data["low_stock_products"] == 1
    assert data["low_stock_threshold"] >= 2


def test_dashboard_forbidden_for_customers(customer_client):
    response = customer_client.get("/api/v1/admin/dashboard")

    assert response.status_code == 403


def test_audit_log_written_on_product_create(admin_client, db_session):
    response = _create_product(admin_client)

    assert response.status_code == 201

    logs = db_session.scalars(
        select(AuditLog).where(
            AuditLog.entity_type == "product",
            AuditLog.action == "create",
        )
    ).all()

    assert len(logs) == 1
    assert logs[0].entity_id == response.json()["id"]
    assert logs[0].actor_user_id is not None


def test_audit_log_written_on_inventory_adjustment(admin_client, db_session):
    response = _create_product(admin_client)
    product_id = response.json()["id"]

    adjustment = admin_client.post(
        f"/api/v1/products/{product_id}/adjust-stock",
        json={"quantity_change": -3, "reason": "Damaged stock"},
    )

    assert adjustment.status_code == 200

    logs = db_session.scalars(
        select(AuditLog).where(
            AuditLog.entity_type == "product",
            AuditLog.action == "inventory_adjustment",
        )
    ).all()

    assert len(logs) == 1
    assert '"reason": "Damaged stock"' in logs[0].details


def test_audit_logs_endpoint_requires_staff(customer_client):
    response = customer_client.get("/api/v1/admin/audit-logs")

    assert response.status_code == 403


def test_audit_logs_endpoint_lists_entries(staff_client, admin_client):
    _create_product(admin_client)

    response = staff_client.get("/api/v1/admin/audit-logs")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["action"] == "create"
    assert data["items"][0]["entity_type"] == "product"


def test_low_stock_filter(admin_client, client):
    _create_product(admin_client)
    _create_product(
        admin_client,
        name="Low Stock",
        slug="low-stock-product",
        sku="SKU-LOW",
        stock_quantity=1,
    )

    response = client.get("/api/v1/products?low_stock=true")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["items"][0]["name"] == "Low Stock"


def test_enquiry_honeypot_silently_discarded(client, db_session):
    response = client.post(
        "/api/v1/enquiries",
        json={
            "service_type": "mobile_recharge",
            "name": "Bot",
            "phone": "9999999999",
            "message": "Buy my SEO services",
            "preferred_contact_time": "anytime",
            "consent": True,
            "website": "https://spam.example.com",
        },
    )

    assert response.status_code == 201
    assert response.json()["id"] == 0

    assert db_session.scalars(select(Enquiry)).all() == []


def test_service_request_honeypot_silently_discarded(client, db_session):
    service = Service(
        name="Printing",
        slug="printing",
        flow_type="quote",
        is_active=True,
    )
    db_session.add(service)
    db_session.flush()

    response = client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Bot",
            "phone": "9999999999",
            "requirements": "spam",
            "website": "https://spam.example.com",
        },
    )

    assert response.status_code == 201
    assert response.json()["id"] == 0

    assert db_session.scalars(select(ServiceRequest)).all() == []
