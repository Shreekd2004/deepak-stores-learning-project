import smtplib

import pytest
from celery.exceptions import MaxRetriesExceededError
from sqlalchemy import select

import app.tasks.auth_notifications as auth_notifications
from app.core.security import hash_password
from app.core.time import utc_now
from app.models.email_otp import EmailOTP
from app.models.notification import NotificationAudit
from app.models.user import User
from app.services import email_service
from app.services.otp_service import EMAIL_VERIFICATION_PURPOSE


def create_challenge(db_session):
    user = User(
        email="recipient@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="OTP Recipient",
        role="customer",
        is_active=True,
        email_verified_at=utc_now(),
    )
    db_session.add(user)
    db_session.flush()
    challenge = EmailOTP(
        user_id=user.id,
        purpose=EMAIL_VERIFICATION_PURPOSE,
        code_hash=hash_password("123456"),
        expires_at=utc_now(),
    )
    db_session.add(challenge)
    # The API commits OTP challenges before a worker can receive them.
    db_session.commit()
    return challenge


def test_auth_otp_task_sends_email_and_records_safe_audit(db_session, monkeypatch):
    challenge = create_challenge(db_session)
    delivered = []

    monkeypatch.setattr(auth_notifications, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(db_session, "close", lambda: None)
    monkeypatch.setattr(
        auth_notifications,
        "send_email",
        lambda **message: delivered.append(message),
    )

    result = auth_notifications.send_auth_otp.run(challenge.id, "123456")

    assert result == {"status": "sent", "otp_id": challenge.id}
    assert delivered[0]["recipient"] == "recipient@test.com"
    assert "123456" in delivered[0]["body"]
    audit = db_session.scalar(
        select(NotificationAudit).where(
            NotificationAudit.event_type == "auth_email_verification_otp"
        )
    )
    assert audit.status == "sent"
    assert audit.payload is None


def test_auth_otp_task_records_failure_without_exposing_code(db_session, monkeypatch):
    challenge = create_challenge(db_session)
    monkeypatch.setattr(auth_notifications, "SessionLocal", lambda: db_session)
    monkeypatch.setattr(db_session, "close", lambda: None)

    def fail_delivery(**message):
        raise smtplib.SMTPException("SMTP unavailable")

    monkeypatch.setattr(auth_notifications, "send_email", fail_delivery)
    monkeypatch.setattr(
        auth_notifications.send_auth_otp,
        "retry",
        lambda **kwargs: MaxRetriesExceededError(),
    )

    result = auth_notifications.send_auth_otp.run(challenge.id, "123456")

    assert result == {"status": "failed", "otp_id": challenge.id}
    audit = db_session.scalar(
        select(NotificationAudit).where(
            NotificationAudit.event_type == "auth_email_verification_otp"
        )
    )
    assert audit.status == "failed"
    assert audit.error_message == "SMTP unavailable"
    assert "123456" not in audit.error_message


def test_smtp_email_service_uses_tls_and_app_password(monkeypatch):
    smtp_instances = []

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            self.host = host
            self.port = port
            self.timeout = timeout
            self.tls_started = False
            self.login_args = None
            self.message = None
            smtp_instances.append(self)

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc_value, traceback):
            return None

        def starttls(self):
            self.tls_started = True

        def login(self, username, password):
            self.login_args = (username, password)

        def send_message(self, message):
            self.message = message

    monkeypatch.setattr(email_service.smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(email_service.settings, "SMTP_USERNAME", "sender@test.com")
    monkeypatch.setattr(email_service.settings, "SMTP_PASSWORD", "fake-app-password")
    monkeypatch.setattr(email_service.settings, "SMTP_FROM_EMAIL", "sender@test.com")

    email_service.send_email(
        recipient="recipient@test.com",
        subject="Test OTP",
        body="Your test OTP is 123456",
    )

    smtp = smtp_instances[0]
    assert smtp.tls_started
    assert smtp.login_args == ("sender@test.com", "fake-app-password")
    assert smtp.message["To"] == "recipient@test.com"


def test_smtp_email_service_requires_configuration(monkeypatch):
    monkeypatch.setattr(email_service.settings, "SMTP_USERNAME", "")
    monkeypatch.setattr(email_service.settings, "SMTP_PASSWORD", "")

    with pytest.raises(email_service.EmailConfigurationError):
        email_service.send_email(
            recipient="recipient@test.com",
            subject="Test",
            body="Test",
        )
