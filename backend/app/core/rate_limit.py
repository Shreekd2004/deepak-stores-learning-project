import os

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from starlette.requests import Request

from app.core.config import settings

IS_TEST = (
    os.environ.get("PYTEST_CURRENT_TEST") is not None
    or settings.ENVIRONMENT.lower() == "test"
)
REDIS_URL = settings.CELERY_RESULT_BACKEND

# Tests use isolated in-memory counters. Development and production use Redis
# so limits survive restarts and are shared by every application process.
storage_uri = "memory://" if IS_TEST else REDIS_URL


async def set_email_rate_limit_key(request: Request) -> None:
    """Read the cached JSON body without adding another FastAPI body field."""
    try:
        body = await request.json()
    except ValueError:
        return

    if not isinstance(body, dict):
        return

    email = body.get("email")
    if isinstance(email, str) and email.strip():
        request.state.rate_limit_email = email.strip().lower()


def get_email_rate_limit_key(request: Request) -> str:
    email = getattr(request.state, "rate_limit_email", None)
    if isinstance(email, str) and email:
        return email
    return get_remote_address(request) or "unknown"


limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["1000 per hour"],
    storage_uri=storage_uri,
)

rate_limit_exceeded_handler = _rate_limit_exceeded_handler
