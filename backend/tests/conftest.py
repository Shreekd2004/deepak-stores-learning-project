import os

os.environ["ENVIRONMENT"] = "test"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.rate_limit import limiter
from app.core.security import hash_password
from app.core.time import utc_now
from app.db.database import get_db
from app.main import app
from app.models.category import Category
from app.models.user import User
from app.worker import celery_app

TEST_DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5433/deepak_stores_test",
)

celery_app.conf.update(task_always_eager=True)

test_engine = create_engine(TEST_DATABASE_URL)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    autocommit=False,
    join_transaction_mode="create_savepoint",
)


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    limiter.reset()
    yield


@pytest.fixture(autouse=True)
def prevent_auth_email_delivery(monkeypatch):
    # API/service tests use an isolated database and must never send real email.
    monkeypatch.setattr(
        "app.services.auth_service.queue_auth_otp",
        lambda otp_id, code: None,
    )
    monkeypatch.setattr(
        "app.services.password_reset_service.queue_auth_otp",
        lambda otp_id, code: None,
    )


@pytest.fixture
def db_session():
    connection = test_engine.connect()

    # Start with a completely clean test database.
    tables = [
        "audit_logs",
        "email_otps",
        "password_reset_tokens",
        "uploads",
        "service_requests",
        "services",
        "product_images",
        "order_status_history",
        "order_items",
        "orders",
        "notification_audits",
        "products",
        "categories",
        "users",
    ]

    connection.execute(
        text("TRUNCATE " + ", ".join(tables) + " RESTART IDENTITY CASCADE")
    )
    connection.commit()

    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    category = Category(
        name="Test Category",
        slug="test-category",
        description="Test category",
        is_active=True,
    )

    session.add(category)
    session.flush()

    try:
        yield session
    finally:
        session.close()

        if transaction.is_active:
            transaction.rollback()

        connection.close()


@pytest.fixture
def admin_user(db_session):
    user = User(
        email="admin@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Test Admin",
        role="admin",
        is_active=True,
        email_verified_at=utc_now(),
    )

    db_session.add(user)
    db_session.flush()

    return user


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def admin_client(db_session, admin_user):
    from app.core.security import create_access_token

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    token = create_access_token(user_id=admin_user.id)

    with TestClient(app) as test_client:
        test_client.headers.update(
            {
                "Authorization": f"Bearer {token}",
            }
        )

        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def customer_client(db_session):
    from app.core.security import create_access_token, hash_password
    from app.models.user import User

    user = User(
        email="customer@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Test Customer",
        role="customer",
        is_active=True,
        email_verified_at=utc_now(),
    )

    db_session.add(user)
    db_session.flush()

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    token = create_access_token(user_id=user.id)

    with TestClient(app) as test_client:
        test_client.headers.update(
            {
                "Authorization": f"Bearer {token}",
            }
        )

        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def staff_client(db_session):
    from app.core.security import create_access_token, hash_password

    user = User(
        email="staff@test.com",
        password_hash=hash_password("TestPassword123"),
        full_name="Test Staff",
        role="staff",
        is_active=True,
        email_verified_at=utc_now(),
    )

    db_session.add(user)
    db_session.flush()

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    token = create_access_token(user_id=user.id)

    with TestClient(app) as test_client:
        test_client.headers.update(
            {
                "Authorization": f"Bearer {token}",
            }
        )

        yield test_client

    app.dependency_overrides.clear()
