from app.core.security import create_access_token, hash_password
from app.models.user import User


def test_register_customer(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newcustomer@test.com",
            "password": "TestPassword123",
            "full_name": "New Customer",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["email"] == "newcustomer@test.com"
    assert data["full_name"] == "New Customer"
    assert data["role"] == "customer"
    assert data["is_active"] is True
    assert "password" not in data
    assert "password_hash" not in data


def test_register_duplicate_email(client, db_session):
    user = User(
        email="existing@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Existing User",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "existing@test.com",
            "password": "TestPassword123",
            "full_name": "Another User",
        },
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"


def test_login_success(client, db_session):
    user = User(
        email="login@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Login User",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "login@test.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["token_type"] == "bearer"
    assert data["access_token"]


def test_login_wrong_password(client, db_session):
    user = User(
        email="wrong-password@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Wrong Password",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "wrong-password@test.com",
            "password": "WrongPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_unknown_email(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "does-not-exist@test.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_inactive_user_cannot_login(client, db_session):
    user = User(
        email="inactive@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Inactive User",
        role="customer",
        is_active=False,
    )

    db_session.add(user)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "inactive@test.com",
            "password": "TestPassword123",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_me_requires_authentication(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_me_returns_current_user(client, db_session):
    user = User(
        email="me@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Me User",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    token = create_access_token(user.id)

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == user.id
    assert data["email"] == "me@test.com"
    assert data["full_name"] == "Me User"
    assert data["role"] == "customer"
    assert data["is_active"] is True


def test_admin_can_access_admin_endpoint(admin_client):
    response = admin_client.get("/api/v1/auth/admin-test")

    assert response.status_code == 200
    assert response.json()["message"] == "You are an admin"


def test_customer_cannot_access_admin_endpoint(customer_client):
    response = customer_client.get("/api/v1/auth/admin-test")

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_staff_cannot_access_admin_endpoint(staff_client):
    response = staff_client.get("/api/v1/auth/admin-test")

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_invalid_token_is_rejected(client):
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid authentication token"


def test_inactive_user_token_is_rejected(client, db_session):
    user = User(
        email="inactive-token@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Inactive Token",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    token = create_access_token(user.id)

    user.is_active = False
    db_session.flush()

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "User not found"
