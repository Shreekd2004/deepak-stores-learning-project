from app.worker import celery_app


@celery_app.task
def sample_task() -> str:
    return "Celery is working!"
