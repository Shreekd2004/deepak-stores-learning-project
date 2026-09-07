from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.services.password_reset_service import (
    create_password_reset_token,
    get_valid_reset_token,
    request_password_reset,
    reset_password,
)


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


def test_logout_returns_no_content(client):
    response = client.post("/api/v1/auth/logout")

    assert response.status_code == 204
    assert response.content == b""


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


def test_forgot_password_returns_204_for_existing_user(client, db_session):
    user = User(
        email="forgot@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Forgot User",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "forgot@test.com"},
    )

    assert response.status_code == 204

    reset_token = db_session.scalar(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    assert reset_token is not None
    assert reset_token.used is False


def test_forgot_password_returns_204_for_unknown_user(client):
    response = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "unknown@test.com"},
    )

    assert response.status_code == 204


def test_forgot_password_creates_token_with_expiry(db_session):
    user = User(
        email="token-expiry@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Token Expiry",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)

    assert reset_token.token is not None
    assert reset_token.user_id == user.id
    assert reset_token.used is False
    assert reset_token.expires_at is not None


def test_get_valid_reset_token_returns_token(db_session):
    user = User(
        email="valid-token@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Valid Token",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)

    found = get_valid_reset_token(db=db_session, token=reset_token.token)

    assert found is not None
    assert found.id == reset_token.id


def test_get_valid_reset_token_returns_none_for_used_token(db_session):
    user = User(
        email="used-token@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Used Token",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)
    reset_token.used = True
    db_session.flush()

    found = get_valid_reset_token(db=db_session, token=reset_token.token)

    assert found is None


def test_get_valid_reset_token_returns_none_for_expired_token(db_session):
    from datetime import UTC, datetime, timedelta

    user = User(
        email="expired-token@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Expired Token",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)
    reset_token.expires_at = datetime.now(UTC).replace(tzinfo=None) - timedelta(hours=1)
    db_session.flush()

    found = get_valid_reset_token(db=db_session, token=reset_token.token)

    assert found is None


def test_reset_password_success(db_session):
    user = User(
        email="reset-success@test.com",
        password_hash=hash_password("OldPassword123"),
        full_name="Reset Success",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)

    from app.schemas.auth import ResetPasswordRequest

    request_data = ResetPasswordRequest(
        token=reset_token.token,
        password="NewPassword123",
    )
    result = reset_password(db=db_session, request_data=request_data)

    assert result is True

    db_session.refresh(user)
    assert user.password_hash != hash_password("OldPassword123")

    db_session.refresh(reset_token)
    assert reset_token.used is True


def test_reset_password_fails_for_invalid_token(db_session):
    from app.schemas.auth import ResetPasswordRequest

    request_data = ResetPasswordRequest(
        token="invalid-token", password="NewPassword123"
    )
    result = reset_password(db=db_session, request_data=request_data)

    assert result is False


def test_reset_password_endpoint_success(client, db_session):
    user = User(
        email="reset-endpoint@test.com",
        password_hash=hash_password("OldPassword123"),
        full_name="Reset Endpoint",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    reset_token = create_password_reset_token(db=db_session, user=user)

    response = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token.token, "password": "NewPassword123"},
    )

    assert response.status_code == 204

    db_session.refresh(user)
    assert user.password_hash != hash_password("OldPassword123")


def test_reset_password_endpoint_fails_for_invalid_token(client):
    response = client.post(
        "/api/v1/auth/reset-password",
        json={"token": "invalid-token", "password": "NewPassword123"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid or expired reset token"


def test_request_password_reset_service_creates_token(db_session):
    user = User(
        email="service-forgot@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Service Forgot",
        role="customer",
        is_active=True,
    )

    db_session.add(user)
    db_session.flush()

    from app.schemas.auth import ForgotPasswordRequest

    request_password_reset(
        db=db_session,
        request_data=ForgotPasswordRequest(email="service-forgot@test.com"),
    )

    reset_token = db_session.scalar(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    assert reset_token is not None
