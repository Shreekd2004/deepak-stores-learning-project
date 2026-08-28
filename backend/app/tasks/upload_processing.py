from app.core.config import BASE_DIR, settings
from app.db.database import SessionLocal
from app.services.local_storage import LocalStorage
from app.worker import celery_app

storage = LocalStorage()


@celery_app.task(
    name="process_upload_metadata",
)
def process_upload_metadata(
    upload_id: int,
) -> dict:
    from app.models.upload import Upload

    db = SessionLocal()

    try:
        upload = db.get(
            Upload,
            upload_id,
        )

        if upload is None:
            return {
                "status": "not_found",
                "upload_id": upload_id,
            }

        path = BASE_DIR / settings.UPLOAD_DIR / upload.storage_key

        if not path.exists():
            return {
                "status": "missing_file",
                "upload_id": upload_id,
            }

        actual_size = path.stat().st_size

        if actual_size != upload.size_bytes:
            return {
                "status": "size_mismatch",
                "upload_id": upload_id,
                "expected_size": upload.size_bytes,
                "actual_size": actual_size,
            }

        return {
            "status": "verified",
            "upload_id": upload_id,
            "size_bytes": actual_size,
        }

    finally:
        db.close()
