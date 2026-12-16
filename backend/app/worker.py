from celery import Celery

from app.core.config import settings

celery_app = Celery(
    "deepak_stores",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=[
        "app.tasks.auth_notifications",
        "app.tasks.celery_test_task",
        "app.tasks.enquiry_notifications",
        "app.tasks.order_notifications",
        "app.tasks.upload_processing",
        "app.tasks.service_request_notifications",
    ],
)
