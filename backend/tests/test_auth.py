from datetime import timedelta

from sqlalchemy import select

from app.core.security import create_access_token, hash_password, verify_password
from app.core.time import utc_now
from app.models.email_otp import EmailOTP
from app.models.password_reset_token import PasswordResetToken
from app.models.user import User
from app.services.otp_service import (
    EMAIL_VERIFICATION_PURPOSE,
    PASSWORD_RESET_PURPOSE,
)
from app.services.password_reset_service import (
    create_password_reset_token,
    get_valid_reset_token,
    hash_reset_token,
    reset_password,
)


def create_test_user(db_session, *, email="user@test.com", verified=True):
    user = User(
        email=email,
        password_hash=hash_password("TestPassword123"),
        full_name="Test User",
        phone="+919876543210",
        role="customer",
        is_active=True,
        email_verified_at=utc_now() if verified else None,
    )
    db_session.add(user)
    db_session.flush()
    return user


def register_customer(client, email="newcustomer@test.com"):
    return client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "TestPassword123",
            "full_name": "New Customer",
            "phone": "98765 43210",
        },
    )


def latest_otp(db_session, user_id, purpose):
    return db_session.scalar(
        select(EmailOTP)
        .where(EmailOTP.user_id == user_id, EmailOTP.purpose == purpose)
        .order_by(EmailOTP.id.desc())
        .limit(1)
    )


def test_register_customer_requires_phone_and_queues_email_verification(
    client, db_session, monkeypatch
):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")

    response = register_customer(client)

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newcustomer@test.com"
    assert data["phone"] == "+919876543210"
    assert data["role"] == "customer"
    assert "password" not in data
    assert "password_hash" not in data

    user = db_session.scalar(select(User).where(User.email == data["email"]))
    assert user is not None
    assert user.email_verified_at is None
    challenge = latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE)
    assert challenge is not None
    assert challenge.code_hash != "123456"
    assert verify_password("123456", challenge.code_hash)


def test_register_rejects_invalid_phone(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "invalid-phone@test.com",
            "password": "TestPassword123",
            "full_name": "Invalid Phone",
            "phone": "123",
        },
    )
    assert response.status_code == 422


def test_register_duplicate_email(client, db_session):
    create_test_user(db_session, email="existing@test.com")
    response = register_customer(client, email="existing@test.com")
    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"


def test_email_verification_success_returns_usable_token(
    client, db_session, monkeypatch
):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    register_customer(client)

    response = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "newcustomer@test.com", "otp": "123456"},
    )
    assert response.status_code == 200
    token = response.json()["access_token"]

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me.status_code == 200
    assert me.json()["phone"] == "+919876543210"

    user = db_session.scalar(select(User).where(User.email == "newcustomer@test.com"))
    assert user.email_verified_at is not None
    challenge = latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE)
    assert challenge.consumed_at is not None


def test_unverified_user_cannot_login(client, db_session):
    create_test_user(db_session, email="unverified@test.com", verified=False)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "unverified@test.com", "password": "TestPassword123"},
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Please verify your email before signing in"


def test_unverified_user_token_is_rejected(client, db_session):
    user = create_test_user(db_session, verified=False)
    token = create_access_token(user.id, user.auth_version)
    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 401


def test_wrong_email_verification_otp_counts_attempts(client, db_session, monkeypatch):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    register_customer(client)
    user = db_session.scalar(select(User).where(User.email == "newcustomer@test.com"))

    response = client.post(
        "/api/v1/auth/verify-email",
        json={"email": user.email, "otp": "000000"},
    )
    assert response.status_code == 400
    challenge = latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE)
    assert challenge.attempts == 1


def test_expired_email_verification_otp_is_rejected(client, db_session, monkeypatch):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    register_customer(client)
    user = db_session.scalar(select(User).where(User.email == "newcustomer@test.com"))
    challenge = latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE)
    challenge.expires_at = utc_now() - timedelta(minutes=1)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/verify-email",
        json={"email": user.email, "otp": "123456"},
    )
    assert response.status_code == 400


def test_otp_is_locked_after_five_wrong_attempts(client, db_session, monkeypatch):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    register_customer(client)
    user = db_session.scalar(select(User).where(User.email == "newcustomer@test.com"))

    for _ in range(5):
        response = client.post(
            "/api/v1/auth/verify-email",
            json={"email": user.email, "otp": "000000"},
        )
        assert response.status_code == 400

    response = client.post(
        "/api/v1/auth/verify-email",
        json={"email": user.email, "otp": "123456"},
    )
    assert response.status_code == 400


def test_resend_verification_has_cooldown_and_invalidates_old_otp(
    client, db_session, monkeypatch
):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    register_customer(client)
    user = db_session.scalar(select(User).where(User.email == "newcustomer@test.com"))
    first = latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE)

    response = client.post(
        "/api/v1/auth/resend-verification", json={"email": user.email}
    )
    assert response.status_code == 204
    assert db_session.query(EmailOTP).count() == 1

    first.created_at = utc_now() - timedelta(seconds=61)
    db_session.flush()
    response = client.post(
        "/api/v1/auth/resend-verification", json={"email": user.email}
    )
    assert response.status_code == 204
    assert db_session.query(EmailOTP).count() == 2
    db_session.refresh(first)
    assert first.consumed_at is not None


def test_resend_verification_rate_limit_is_independent_per_email(client, db_session):
    users = [
        create_test_user(
            db_session,
            email=f"resend-{index}@test.com",
            verified=False,
        )
        for index in range(4)
    ]

    for user in users:
        response = client.post(
            "/api/v1/auth/resend-verification",
            json={"email": user.email},
        )
        assert response.status_code == 204


def test_resend_verification_retains_per_email_limit(client, db_session):
    user = create_test_user(db_session, verified=False)

    for _ in range(3):
        response = client.post(
            "/api/v1/auth/resend-verification",
            json={"email": user.email},
        )
        assert response.status_code == 204

    response = client.post(
        "/api/v1/auth/resend-verification",
        json={"email": user.email},
    )
    assert response.status_code == 429


def test_email_verification_rate_limit_is_independent_per_email(client, db_session):
    users = [
        create_test_user(
            db_session,
            email=f"verify-{index}@test.com",
            verified=False,
        )
        for index in range(11)
    ]

    for user in users:
        response = client.post(
            "/api/v1/auth/verify-email",
            json={"email": user.email, "otp": "123456"},
        )
        assert response.status_code == 400


def test_logout_returns_no_content(client):
    response = client.post("/api/v1/auth/logout")
    assert response.status_code == 204
    assert response.content == b""


def test_login_success(client, db_session):
    create_test_user(db_session, email="login@test.com")
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "login@test.com", "password": "TestPassword123"},
    )
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["access_token"]


def test_login_wrong_password(client, db_session):
    create_test_user(db_session, email="wrong-password@test.com")
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "wrong-password@test.com", "password": "WrongPassword123"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_unknown_email(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "does-not-exist@test.com", "password": "TestPassword123"},
    )
    assert response.status_code == 401


def test_inactive_user_cannot_login(client, db_session):
    user = create_test_user(db_session, email="inactive@test.com")
    user.is_active = False
    db_session.flush()
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@test.com", "password": "TestPassword123"},
    )
    assert response.status_code == 401


def test_me_requires_authentication(client):
    assert client.get("/api/v1/auth/me").status_code == 401


def test_me_returns_current_user(client, db_session):
    user = create_test_user(db_session, email="me@test.com")
    token = create_access_token(user.id, user.auth_version)
    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == "me@test.com"
    assert response.json()["phone"] == "+919876543210"


def test_admin_can_access_admin_endpoint(admin_client):
    response = admin_client.get("/api/v1/auth/admin-test")
    assert response.status_code == 200


def test_customer_cannot_access_admin_endpoint(customer_client):
    assert customer_client.get("/api/v1/auth/admin-test").status_code == 403


def test_staff_cannot_access_admin_endpoint(staff_client):
    assert staff_client.get("/api/v1/auth/admin-test").status_code == 403


def test_invalid_token_is_rejected(client):
    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": "Bearer invalid-token"}
    )
    assert response.status_code == 401


def test_admin_created_user_must_verify_email(admin_client, db_session):
    response = admin_client.post(
        "/api/v1/auth/admin/users",
        json={
            "email": "newstaff@test.com",
            "password": "TestPassword123",
            "full_name": "New Staff",
            "role": "staff",
        },
    )
    assert response.status_code == 201
    user = db_session.scalar(select(User).where(User.email == "newstaff@test.com"))
    assert user.email_verified_at is None
    assert latest_otp(db_session, user.id, EMAIL_VERIFICATION_PURPOSE) is not None


def test_admin_cannot_create_customer_account(admin_client, db_session):
    response = admin_client.post(
        "/api/v1/auth/admin/users",
        json={
            "email": "customer@test.com",
            "password": "TestPassword123",
            "full_name": "Customer",
            "role": "customer",
        },
    )

    assert response.status_code == 422
    assert (
        db_session.scalar(select(User).where(User.email == "customer@test.com")) is None
    )


def test_admin_created_staff_can_verify_email(admin_client, db_session, monkeypatch):
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    created = admin_client.post(
        "/api/v1/auth/admin/users",
        json={
            "email": "verified-staff@test.com",
            "password": "TestPassword123",
            "full_name": "Verified Staff",
            "role": "staff",
        },
    )
    assert created.status_code == 201
    assert created.json()["email_verified_at"] is None

    verified = admin_client.post(
        "/api/v1/auth/verify-email",
        json={"email": "verified-staff@test.com", "otp": "123456"},
    )

    assert verified.status_code == 200
    user = db_session.scalar(
        select(User).where(User.email == "verified-staff@test.com")
    )
    assert user is not None
    assert user.role == "staff"
    assert user.email_verified_at is not None


def test_customer_account_is_read_only_for_admin(admin_client, db_session):
    customer = create_test_user(db_session, email="read-only@test.com")

    updated = admin_client.patch(
        f"/api/v1/auth/admin/users/{customer.id}",
        json={"full_name": "Changed Customer"},
    )
    deleted = admin_client.delete(f"/api/v1/auth/admin/users/{customer.id}")

    assert updated.status_code == 403
    assert updated.json()["detail"] == "Customer accounts are read-only"
    assert deleted.status_code == 403
    db_session.refresh(customer)
    assert customer.full_name == "Test User"
    assert customer.is_active is True


def test_admin_can_update_staff_account(admin_client, db_session):
    staff = create_test_user(db_session, email="staff-update@test.com")
    staff.role = "staff"
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/auth/admin/users/{staff.id}",
        json={"full_name": "Updated Staff", "role": "admin"},
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Updated Staff"
    assert response.json()["role"] == "admin"
    assert response.json()["email_verified_at"] is not None


def test_admin_cannot_demote_or_deactivate_self(admin_client, admin_user, db_session):
    demoted = admin_client.patch(
        f"/api/v1/auth/admin/users/{admin_user.id}",
        json={"role": "staff"},
    )
    deactivated = admin_client.patch(
        f"/api/v1/auth/admin/users/{admin_user.id}",
        json={"is_active": False},
    )

    assert demoted.status_code == 400
    assert demoted.json()["detail"] == "Cannot change your own role"
    assert deactivated.status_code == 400
    assert deactivated.json()["detail"] == "Cannot deactivate your own account"
    db_session.refresh(admin_user)
    assert admin_user.role == "admin"
    assert admin_user.is_active is True


def test_forgot_password_creates_otp_but_not_reset_token(client, db_session):
    user = create_test_user(db_session, email="forgot@test.com")
    response = client.post(
        "/api/v1/auth/forgot-password", json={"email": "forgot@test.com"}
    )
    assert response.status_code == 204
    assert latest_otp(db_session, user.id, PASSWORD_RESET_PURPOSE) is not None
    assert db_session.query(PasswordResetToken).count() == 0


def test_forgot_password_is_generic_for_unknown_and_unverified_users(
    client, db_session
):
    unverified = create_test_user(
        db_session, email="unverified-reset@test.com", verified=False
    )
    unknown = client.post(
        "/api/v1/auth/forgot-password", json={"email": "unknown@test.com"}
    )
    unverified_response = client.post(
        "/api/v1/auth/forgot-password", json={"email": unverified.email}
    )
    assert unknown.status_code == 204
    assert unverified_response.status_code == 204
    assert db_session.query(EmailOTP).count() == 0


def test_verify_reset_otp_returns_single_use_hashed_token(
    client, db_session, monkeypatch
):
    user = create_test_user(db_session, email="reset-otp@test.com")
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    client.post("/api/v1/auth/forgot-password", json={"email": user.email})

    response = client.post(
        "/api/v1/auth/verify-reset-otp",
        json={"email": user.email, "otp": "123456"},
    )
    assert response.status_code == 200
    raw_token = response.json()["reset_token"]
    stored = db_session.scalar(
        select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
    )
    assert stored.token_hash == hash_reset_token(raw_token)
    assert stored.token_hash != raw_token
    assert get_valid_reset_token(db_session, raw_token) is not None


def test_verify_reset_otp_rejects_wrong_code(client, db_session, monkeypatch):
    user = create_test_user(db_session, email="wrong-reset-otp@test.com")
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    client.post("/api/v1/auth/forgot-password", json={"email": user.email})
    response = client.post(
        "/api/v1/auth/verify-reset-otp",
        json={"email": user.email, "otp": "000000"},
    )
    assert response.status_code == 400


def test_reset_password_success_invalidates_token_and_old_sessions(
    client, db_session, monkeypatch
):
    user = create_test_user(db_session, email="reset-success@test.com")
    old_jwt = create_access_token(user.id, user.auth_version)
    monkeypatch.setattr("app.services.otp_service.generate_otp", lambda: "123456")
    client.post("/api/v1/auth/forgot-password", json={"email": user.email})
    token_response = client.post(
        "/api/v1/auth/verify-reset-otp",
        json={"email": user.email, "otp": "123456"},
    )
    reset_token = token_response.json()["reset_token"]

    response = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "password": "NewPassword123"},
    )
    assert response.status_code == 204
    db_session.refresh(user)
    assert verify_password("NewPassword123", user.password_hash)
    assert not verify_password("TestPassword123", user.password_hash)

    old_session = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {old_jwt}"}
    )
    assert old_session.status_code == 401

    reused = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "password": "AnotherPassword123"},
    )
    assert reused.status_code == 400

    login = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "NewPassword123"},
    )
    assert login.status_code == 200


def test_expired_reset_token_is_rejected(db_session):
    user = create_test_user(db_session, email="expired-token@test.com")
    raw_token = create_password_reset_token(db_session, user=user)
    stored = get_valid_reset_token(db_session, raw_token)
    assert stored is not None
    stored.expires_at = utc_now() - timedelta(minutes=1)
    db_session.flush()

    from app.schemas.auth import ResetPasswordRequest

    assert not reset_password(
        db_session,
        ResetPasswordRequest(token=raw_token, password="NewPassword123"),
    )


def test_change_password_requires_authentication(client):
    response = client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": "TestPassword123",
            "new_password": "NewPassword123",
        },
    )
    assert response.status_code == 401


def test_change_password_rejects_wrong_current_password(client, db_session):
    user = create_test_user(db_session, email="change-wrong@test.com")
    token = create_access_token(user.id, user.auth_version)
    response = client.post(
        "/api/v1/auth/change-password",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "current_password": "WrongPassword123",
            "new_password": "NewPassword123",
        },
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Current password is incorrect"


def test_change_password_success_signs_out_old_sessions(client, db_session):
    user = create_test_user(db_session, email="change-success@test.com")
    old_token = create_access_token(user.id, user.auth_version)
    response = client.post(
        "/api/v1/auth/change-password",
        headers={"Authorization": f"Bearer {old_token}"},
        json={
            "current_password": "TestPassword123",
            "new_password": "NewPassword123",
        },
    )
    assert response.status_code == 204
    db_session.refresh(user)
    assert verify_password("NewPassword123", user.password_hash)

    old_session = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {old_token}"}
    )
    assert old_session.status_code == 401

    login = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "NewPassword123"},
    )
    assert login.status_code == 200
