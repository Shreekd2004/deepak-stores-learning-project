import pytest

from app.db.database import SessionLocal
from app.models.service import Service
from seed import seed

SEED_SERVICE_SLUGS = [
    "printing",
    "tshirt-customisation",
    "binding",
    "photocopying",
]


@pytest.fixture
def seed_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        # Clean up service rows this test created so repeated runs of the
        # test suite don't accumulate rows or hide a broken idempotency
        # check behind rows already inserted by a previous run.
        db.query(Service).filter(Service.slug.in_(SEED_SERVICE_SLUGS)).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_seed_creates_expected_services(seed_db):
    seed(seed_db)

    slugs = {
        s.slug
        for s in seed_db.query(Service)
        .filter(Service.slug.in_(SEED_SERVICE_SLUGS))
        .all()
    }

    assert slugs == set(SEED_SERVICE_SLUGS)


def test_seed_is_idempotent(seed_db):
    seed(seed_db)
    seed(seed_db)

    count = seed_db.query(Service).filter(Service.slug == "printing").count()

    assert count == 1
