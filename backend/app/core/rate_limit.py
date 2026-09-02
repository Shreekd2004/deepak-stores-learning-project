import os

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address

from app.core.config import settings

# Check if we're in test mode or if Redis is not available (Docker service name)
IS_TEST = os.environ.get("PYTEST_CURRENT_TEST") is not None
REDIS_URL = settings.CELERY_RESULT_BACKEND

# Use in-memory storage for tests or when Redis URL points to Docker service
# (which won't work outside Docker)
use_memory_storage = IS_TEST or "redis:6379" in REDIS_URL

storage_uri = "memory://" if use_memory_storage else REDIS_URL

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["1000 per hour"],
    storage_uri=storage_uri,
)

rate_limit_exceeded_handler = _rate_limit_exceeded_handler
