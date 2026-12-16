from typing import Any

import pytest

from app.core.time import utc_now
from app.models.user import User
from app.schemas.enquiry import EnquiryCreate, EnquiryStaffUpdate
from app.services.enquiry_service import (
    create_enquiry,
    get_all_enquiries,
    get_customer_enquiries,
    update_enquiry_by_staff,
)


def make_enquiry_data(**overrides: Any) -> EnquiryCreate:
    data: dict[str, Any] = {
        "service_type": "mobile_recharge",
        "name": "Test Customer",
        "phone": "9876543210",
        "message": "I need help with a recharge.",
        "preferred_contact_time": "Evening",
        "consent": True,
    }
    data.update(overrides)
    return EnquiryCreate(**data)


def test_create_anonymous_enquiry(db_session):
    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    assert enquiry.id is not None
    assert enquiry.customer_id is None
    assert enquiry.service_type == "mobile_recharge"
    assert enquiry.name == "Test Customer"
    assert enquiry.phone == "9876543210"
    assert enquiry.status == "new"
    assert enquiry.consent_at is not None


def test_create_enquiry_for_authenticated_customer(db_session):
    customer = User(
        email="enquiry-customer@test.com",
        password_hash="test-hash",
        full_name="Enquiry Customer",
        role="customer",
        is_active=True,
    )

    db_session.add(customer)
    db_session.flush()

    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(
            service_type="bank_account_assistance",
        ),
        customer=customer,
    )

    assert enquiry.customer_id == customer.id
    assert enquiry.service_type == "bank_account_assistance"


def test_create_enquiry_requires_consent(db_session):
    with pytest.raises(
        ValueError,
        match="Consent is required to submit an enquiry",
    ):
        create_enquiry(
            db=db_session,
            enquiry_data=make_enquiry_data(consent=False),
        )


def test_create_enquiry_supports_all_service_types(db_session):
    service_types = [
        "mobile_recharge",
        "bank_account_assistance",
        "life_insurance_assistance",
    ]

    for index, service_type in enumerate(service_types):
        enquiry = create_enquiry(
            db=db_session,
            enquiry_data=make_enquiry_data(
                service_type=service_type,
                phone=f"98765432{index:02d}",
            ),
        )

        assert enquiry.service_type == service_type


def test_get_customer_enquiries_only_returns_that_customer(
    db_session,
):
    customer_one = User(
        email="customer-one@test.com",
        password_hash="test-hash",
        full_name="Customer One",
        role="customer",
        is_active=True,
    )

    customer_two = User(
        email="customer-two@test.com",
        password_hash="test-hash",
        full_name="Customer Two",
        role="customer",
        is_active=True,
    )

    db_session.add_all(
        [
            customer_one,
            customer_two,
        ]
    )
    db_session.flush()

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(
            name="Customer One",
            phone="9000000001",
        ),
        customer=customer_one,
    )

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(
            name="Customer Two",
            phone="9000000002",
        ),
        customer=customer_two,
    )

    enquiries = get_customer_enquiries(
        db=db_session,
        customer_id=customer_one.id,
    )

    assert len(enquiries) == 1
    assert enquiries[0].customer_id == customer_one.id
    assert enquiries[0].name == "Customer One"


def test_get_all_enquiries_returns_all_enquiries(db_session):
    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(
            name="Customer One",
            phone="9000000001",
        ),
    )

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(
            name="Customer Two",
            phone="9000000002",
        ),
    )

    enquiries = get_all_enquiries(db=db_session)

    assert len(enquiries) == 2


def test_staff_can_update_status(db_session):
    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    updated = update_enquiry_by_staff(
        db=db_session,
        enquiry_id=enquiry.id,
        update_data=EnquiryStaffUpdate(
            status="contacted",
        ),
    )

    assert updated is not None
    assert updated.status == "contacted"


def test_staff_can_add_internal_notes(db_session):
    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    updated = update_enquiry_by_staff(
        db=db_session,
        enquiry_id=enquiry.id,
        update_data=EnquiryStaffUpdate(
            internal_notes="Customer contacted successfully.",
        ),
    )

    assert updated is not None
    assert updated.internal_notes == "Customer contacted successfully."


def test_staff_can_assign_active_staff(db_session):
    staff = User(
        email="staff-enquiry@test.com",
        password_hash="test-hash",
        full_name="Test Staff",
        role="staff",
        is_active=True,
    )

    db_session.add(staff)
    db_session.flush()

    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    updated = update_enquiry_by_staff(
        db=db_session,
        enquiry_id=enquiry.id,
        update_data=EnquiryStaffUpdate(
            assigned_staff_id=staff.id,
        ),
    )

    assert updated is not None
    assert updated.assigned_staff_id == staff.id


def test_staff_cannot_assign_customer(db_session):
    customer = User(
        email="normal-customer@test.com",
        password_hash="test-hash",
        full_name="Normal Customer",
        role="customer",
        is_active=True,
    )

    db_session.add(customer)
    db_session.flush()

    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    with pytest.raises(
        ValueError,
        match="Assigned user must be an active staff member",
    ):
        update_enquiry_by_staff(
            db=db_session,
            enquiry_id=enquiry.id,
            update_data=EnquiryStaffUpdate(
                assigned_staff_id=customer.id,
            ),
        )


def test_staff_cannot_assign_inactive_staff(db_session):
    staff = User(
        email="inactive-staff@test.com",
        password_hash="test-hash",
        full_name="Inactive Staff",
        role="staff",
        is_active=False,
    )

    db_session.add(staff)
    db_session.flush()

    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(),
    )

    with pytest.raises(
        ValueError,
        match="Assigned user must be an active staff member",
    ):
        update_enquiry_by_staff(
            db=db_session,
            enquiry_id=enquiry.id,
            update_data=EnquiryStaffUpdate(
                assigned_staff_id=staff.id,
            ),
        )


def test_update_nonexistent_enquiry_returns_none(db_session):
    result = update_enquiry_by_staff(
        db=db_session,
        enquiry_id=999999,
        update_data=EnquiryStaffUpdate(
            status="contacted",
        ),
    )

    assert result is None


# API Tests
def test_create_enquiry_anonymous(client):
    response = client.post(
        "/api/v1/enquiries",
        json={
            "service_type": "mobile_recharge",
            "name": "Test Customer",
            "phone": "9876543210",
            "message": "Need help with recharge",
            "preferred_contact_time": "Morning",
            "consent": True,
        },
    )

    assert response.status_code == 201

    data = response.json()
    assert data["service_type"] == "mobile_recharge"
    assert data["name"] == "Test Customer"
    assert data["status"] == "new"
    assert data["customer_id"] is None


def test_create_enquiry_authenticated(customer_client, db_session):
    from app.core.security import create_access_token, hash_password
    from app.models.user import User

    # Create a new user and get a token for them
    user = User(
        email="enquiry-user@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Enquiry User",
        role="customer",
        is_active=True,
        email_verified_at=utc_now(),
    )

    db_session.add(user)
    db_session.flush()

    token = create_access_token(user_id=user.id)

    from fastapi.testclient import TestClient

    from app.db.database import get_db
    from app.main import app

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        test_client.headers.update({"Authorization": f"Bearer {token}"})

        response = test_client.post(
            "/api/v1/enquiries",
            json={
                "service_type": "bank_account_assistance",
                "name": "Enquiry User",
                "phone": "9876543210",
                "message": "Need help with bank account",
                "preferred_contact_time": "Afternoon",
                "consent": True,
            },
        )

    app.dependency_overrides.clear()

    assert response.status_code == 201

    data = response.json()
    assert data["service_type"] == "bank_account_assistance"
    assert data["customer_id"] == user.id


def test_create_enquiry_requires_consent_api(client):
    response = client.post(
        "/api/v1/enquiries",
        json={
            "service_type": "mobile_recharge",
            "name": "Test Customer",
            "phone": "9876543210",
            "message": "Need help",
            "preferred_contact_time": "Morning",
            "consent": False,
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Consent is required to submit an enquiry"


def test_customer_can_list_own_enquiries(customer_client, db_session):
    # Use the fixture's user (customer@test.com)
    from app.models.user import User
    from app.services.enquiry_service import create_enquiry

    user = db_session.query(User).filter(User.email == "customer@test.com").first()
    assert user is not None

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(name="User One", phone="9000000001"),
        customer=user,
    )

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(name="User Two", phone="9000000002"),
        customer=user,
    )

    response = customer_client.get("/api/v1/enquiries")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert all(e["customer_id"] == user.id for e in data)


def test_customer_cannot_access_admin_enquiries_list(customer_client):
    response = customer_client.get("/api/v1/enquiries/admin/all")

    assert response.status_code == 403


def test_staff_can_access_admin_enquiries_list(admin_client, db_session):
    from app.services.enquiry_service import create_enquiry

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(name="Test One", phone="9000000001"),
    )

    create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(name="Test Two", phone="9000000002"),
    )

    response = admin_client.get("/api/v1/enquiries/admin/all")

    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2


def test_staff_can_update_enquiry(admin_client, db_session):
    from app.services.enquiry_service import create_enquiry

    enquiry = create_enquiry(
        db=db_session,
        enquiry_data=make_enquiry_data(name="Test Update", phone="9000000001"),
    )

    response = admin_client.patch(
        f"/api/v1/enquiries/admin/{enquiry.id}",
        json={"status": "contacted"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "contacted"
