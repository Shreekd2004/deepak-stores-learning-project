from app.core.config import BASE_DIR, settings
from app.models.service import Service
from app.models.upload import Upload


def create_service(db_session):
    service = Service(
        name="Printing",
        slug="printing-test",
        flow_type="quote",
        description="Printing service",
        instructions="Upload your document and tell us your requirements.",
        starting_price=10,
        is_active=True,
    )

    db_session.add(service)
    db_session.flush()

    return service


def test_list_services(client, db_session):
    create_service(db_session)

    response = client.get("/api/v1/services")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["name"] == "Printing"
    assert data[0]["slug"] == "printing-test"
    assert data[0]["flow_type"] == "quote"


def test_get_service(client, db_session):
    service = create_service(db_session)

    response = client.get(
        f"/api/v1/services/{service.id}",
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == service.id
    assert data["name"] == "Printing"
    assert data["starting_price"] == 10


def test_get_service_not_found(client):
    response = client.get("/api/v1/services/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Service not found"


def test_inactive_service_is_not_public(
    client,
    db_session,
):
    service = Service(
        name="Inactive Service",
        slug="inactive-service",
        flow_type="quote",
        description="Inactive service",
        instructions="Not available",
        starting_price=10,
        is_active=False,
    )

    db_session.add(service)
    db_session.flush()

    response = client.get(
        f"/api/v1/services/{service.id}",
    )

    assert response.status_code == 404


def test_guest_can_create_service_request(
    client,
    db_session,
):
    service = create_service(db_session)

    response = client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "email": "customer@example.com",
            "requirements": "Print 10 pages in colour.",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["service_id"] == service.id
    assert data["customer_id"] is None
    assert data["customer_name"] == "Test Customer"
    assert data["phone"] == "9876543210"
    assert data["email"] == "customer@example.com"
    assert data["requirements"] == "Print 10 pages in colour."
    assert data["status"] == "submitted"


def test_customer_can_create_service_request(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print 20 pages.",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["service_id"] == service.id
    assert data["customer_id"] is not None
    assert data["status"] == "submitted"


def test_create_service_request_invalid_service(
    client,
):
    response = client.post(
        "/api/v1/services/requests",
        json={
            "service_id": 999999,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Printing request",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Service not found"


def test_customer_can_list_own_service_requests(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print a document.",
        },
    )

    assert create_response.status_code == 201

    response = customer_client.get(
        "/api/v1/services/requests",
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["service_id"] == service.id


def test_guest_cannot_list_service_requests(client):
    response = client.get(
        "/api/v1/services/requests",
    )

    assert response.status_code == 403


def test_staff_can_update_service_request(
    admin_client,
    customer_client,
    db_session,
):
    service = create_service(db_session)

    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print a document.",
        },
    )

    assert create_response.status_code == 201

    request_id = create_response.json()["id"]

    response = admin_client.patch(
        f"/api/v1/services/requests/{request_id}",
        json={
            "status": "quoted",
            "quoted_amount": 500,
            "staff_notes": "Ready for customer approval.",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "quoted"
    assert data["quoted_amount"] == 500
    assert data["staff_notes"] == "Ready for customer approval."


def test_customer_cannot_update_service_request(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    # This request is created by the same customer.
    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print a document.",
        },
    )

    assert create_response.status_code == 201

    request_id = create_response.json()["id"]

    response = customer_client.patch(
        f"/api/v1/services/requests/{request_id}",
        json={
            "status": "completed",
        },
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Staff access required"


def test_staff_update_missing_service_request(
    admin_client,
):
    response = admin_client.patch(
        "/api/v1/services/requests/999999",
        json={
            "status": "quoted",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Service request not found"


def test_staff_can_list_all_service_requests(
    staff_client,
    db_session,
):
    service = create_service(db_session)

    response = staff_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print a document.",
        },
    )

    assert response.status_code == 201

    response = staff_client.get(
        "/api/v1/services/requests/admin/all",
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) >= 1
    assert data[0]["service_id"] == service.id


def test_customer_cannot_list_all_service_requests(
    customer_client,
):
    response = customer_client.get(
        "/api/v1/services/requests/admin/all",
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Staff access required"


def test_guest_cannot_list_all_service_requests(
    client,
):
    response = client.get(
        "/api/v1/services/requests/admin/all",
    )

    assert response.status_code == 401


def test_customer_can_upload_file_to_own_service_request(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Print a document.",
        },
    )

    assert create_response.status_code == 201

    request_id = create_response.json()["id"]

    response = customer_client.post(
        f"/api/v1/services/requests/{request_id}/uploads",
        files={
            "file": (
                "document.pdf",
                b"test pdf content",
                "application/pdf",
            )
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["original_filename"] == "document.pdf"
    assert data["content_type"] == "application/pdf"
    assert data["size_bytes"] == len(b"test pdf content")
    assert data["service_request_id"] == request_id
    assert len(data["checksum"]) == 64

    upload = db_session.query(Upload).filter(Upload.id == data["id"]).first()

    assert upload is not None
    assert upload.storage_key.startswith(f"service-requests/{request_id}/")

    storage_path = BASE_DIR / settings.UPLOAD_DIR / upload.storage_key

    assert storage_path.exists()

    storage_path.unlink(missing_ok=True)


def test_upload_rejects_unsupported_file_type(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Upload test.",
        },
    )

    request_id = create_response.json()["id"]

    response = customer_client.post(
        f"/api/v1/services/requests/{request_id}/uploads",
        files={
            "file": (
                "malware.exe",
                b"fake executable",
                "application/x-msdownload",
            )
        },
    )

    assert response.status_code == 400
    assert "Unsupported file type" in response.json()["detail"]


def test_customer_cannot_upload_to_another_customer_request(
    customer_client,
    db_session,
):
    service = create_service(db_session)

    create_response = customer_client.post(
        "/api/v1/services/requests",
        json={
            "service_id": service.id,
            "customer_name": "Test Customer",
            "phone": "9876543210",
            "requirements": "Private request.",
        },
    )

    request_id = create_response.json()["id"]

    from app.core.security import create_access_token
    from app.models.user import User

    other_user = User(
        email="other@test.com",
        password_hash="test",
        full_name="Other Customer",
        role="customer",
        is_active=True,
    )

    db_session.add(other_user)
    db_session.flush()

    other_token = create_access_token(user_id=other_user.id)

    response = customer_client.post(
        f"/api/v1/services/requests/{request_id}/uploads",
        files={
            "file": (
                "document.pdf",
                b"private document",
                "application/pdf",
            )
        },
        headers={
            "Authorization": f"Bearer {other_token}",
        },
    )

    assert response.status_code == 403


def test_upload_to_missing_service_request_returns_404(
    customer_client,
):
    response = customer_client.post(
        "/api/v1/services/requests/999999/uploads",
        files={
            "file": (
                "document.pdf",
                b"test",
                "application/pdf",
            )
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == ("Service request not found")
