import hashlib
import re
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import BASE_DIR, settings
from app.models.service_request import ServiceRequest
from app.models.upload import Upload
from app.services.local_storage import LocalStorage

ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "text/plain",
}

MAX_FILENAME_LENGTH = 255

storage = LocalStorage()


def sanitize_filename(filename: str) -> str:
    filename = Path(filename).name

    filename = re.sub(
        r"[^A-Za-z0-9._-]",
        "_",
        filename,
    )

    filename = filename[:MAX_FILENAME_LENGTH]

    if not filename:
        raise ValueError("Invalid filename")

    return filename


def validate_upload(
    filename: str,
    content_type: str,
    size_bytes: int,
) -> str:
    safe_filename = sanitize_filename(filename)

    if content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError(f"Unsupported file type: {content_type}")

    if size_bytes <= 0:
        raise ValueError("Uploaded file is empty")

    if size_bytes > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ValueError("Uploaded file exceeds the maximum allowed size")

    return safe_filename


def generate_storage_key(
    service_request_id: int,
    filename: str,
) -> str:
    safe_filename = sanitize_filename(filename)

    return f"service-requests/{service_request_id}/{uuid4().hex}-{safe_filename}"


def calculate_checksum(file_path: Path) -> str:
    digest = hashlib.sha256()

    with file_path.open("rb") as file:
        while chunk := file.read(1024 * 1024):
            digest.update(chunk)

    return digest.hexdigest()


def save_upload(
    db: Session,
    service_request: ServiceRequest,
    upload_file: UploadFile,
    uploaded_by: int | None,
) -> Upload:
    if not upload_file.filename:
        raise ValueError("Filename is required")

    content = upload_file.file.read()

    size_bytes = len(content)

    safe_filename = validate_upload(
        filename=upload_file.filename,
        content_type=upload_file.content_type or "application/octet-stream",
        size_bytes=size_bytes,
    )

    storage_key = generate_storage_key(
        service_request_id=service_request.id,
        filename=safe_filename,
    )

    temporary_path = BASE_DIR / settings.UPLOAD_DIR / f".tmp-{uuid4().hex}"

    try:
        temporary_path.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        temporary_path.write_bytes(content)

        checksum = calculate_checksum(temporary_path)

        storage.save(
            file_path=temporary_path,
            storage_key=storage_key,
        )

        upload = Upload(
            storage_key=storage_key,
            original_filename=safe_filename,
            content_type=upload_file.content_type or "application/octet-stream",
            size_bytes=size_bytes,
            checksum=checksum,
            uploaded_by=uploaded_by,
            service_request_id=service_request.id,
        )

        db.add(upload)
        db.commit()
        db.refresh(upload)

        from app.tasks.upload_processing import (
            process_upload_metadata,
        )

        process_upload_metadata.delay(upload.id)

        return upload

    except Exception:
        storage.delete(storage_key)
        raise

    finally:
        if temporary_path.exists():
            temporary_path.unlink()
