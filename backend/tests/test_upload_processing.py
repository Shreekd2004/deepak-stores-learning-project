from uuid import uuid4

from app.core.config import BASE_DIR, settings
from app.db.database import SessionLocal
from app.models.service import Service
from app.models.service_request import ServiceRequest
from app.models.upload import Upload
from app.tasks.upload_processing import process_upload_metadata


def create_committed_upload():
    db = SessionLocal()

    try:
        unique_suffix = uuid4().hex

        service = Service(
            name="Test Printing",
            slug=f"test-printing-{unique_suffix}",
            flow_type="upload",
            description="Test printing service",
            instructions="Upload your document.",
            starting_price=100,
            is_active=True,
        )

        db.add(service)
        db.flush()

        service_request = ServiceRequest(
            service_id=service.id,
            customer_name="Test Customer",
            phone="9876543210",
            requirements="Print a document.",
            status="submitted",
        )

        db.add(service_request)
        db.flush()

        upload = Upload(
            storage_key="",
            original_filename="test.pdf",
            content_type="application/pdf",
            size_bytes=0,
            checksum="a" * 64,
            service_request_id=service_request.id,
        )

        db.add(upload)
        db.flush()

        upload.storage_key = (
            f"service-requests/{service_request.id}/{uuid4().hex}-test.pdf"
        )

        db.commit()
        db.refresh(upload)

        return db, service_request, upload

    except Exception:
        db.rollback()
        db.close()
        raise


def cleanup_upload_data(
    db,
    service_request,
    upload,
    storage_path=None,
):
    if storage_path is not None:
        storage_path.unlink(missing_ok=True)

    db.delete(upload)
    db.flush()

    db.delete(service_request)
    db.flush()

    db.delete(service_request.service)
    db.commit()
    db.close()


def test_process_upload_metadata_verifies_file():
    content = b"valid upload content"

    db, service_request, upload = create_committed_upload()

    storage_path = BASE_DIR / settings.UPLOAD_DIR / upload.storage_key
    storage_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )
    storage_path.write_bytes(content)

    upload.size_bytes = len(content)
    db.commit()

    try:
        result = process_upload_metadata(upload.id)

        assert result["status"] == "verified"
        assert result["upload_id"] == upload.id
        assert result["size_bytes"] == len(content)

    finally:
        cleanup_upload_data(
            db,
            service_request,
            upload,
            storage_path,
        )


def test_process_upload_metadata_detects_missing_file():
    db, service_request, upload = create_committed_upload()

    upload.size_bytes = 100
    db.commit()

    try:
        result = process_upload_metadata(upload.id)

        assert result["status"] == "missing_file"
        assert result["upload_id"] == upload.id

    finally:
        cleanup_upload_data(
            db,
            service_request,
            upload,
        )


def test_process_upload_metadata_detects_size_mismatch():
    content = b"actual file content"

    db, service_request, upload = create_committed_upload()

    storage_path = BASE_DIR / settings.UPLOAD_DIR / upload.storage_key
    storage_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )
    storage_path.write_bytes(content)

    upload.size_bytes = len(content) + 10
    db.commit()

    try:
        result = process_upload_metadata(upload.id)

        assert result["status"] == "size_mismatch"
        assert result["upload_id"] == upload.id
        assert result["expected_size"] == len(content) + 10
        assert result["actual_size"] == len(content)

    finally:
        cleanup_upload_data(
            db,
            service_request,
            upload,
            storage_path,
        )


def test_process_upload_metadata_handles_missing_upload():
    result = process_upload_metadata(999999)

    assert result["status"] == "not_found"
    assert result["upload_id"] == 999999
