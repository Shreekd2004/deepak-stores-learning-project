import hashlib
from pathlib import Path

import pytest
from fastapi import UploadFile
from starlette.datastructures import Headers

from app.services.upload_service import (
    ALLOWED_CONTENT_TYPES,
    calculate_checksum,
    generate_storage_key,
    sanitize_filename,
    validate_upload,
)


def make_upload_file(
    filename: str,
    content: bytes,
    content_type: str,
) -> UploadFile:
    from io import BytesIO

    return UploadFile(
        file=BytesIO(content),
        filename=filename,
        headers=Headers(
            {
                "content-type": content_type,
            }
        ),
    )


def test_sanitize_filename_removes_path_components():
    result = sanitize_filename("../../secret file.pdf")

    assert result == "secret_file.pdf"


def test_sanitize_filename_replaces_unsafe_characters():
    result = sanitize_filename("my document (final).pdf")

    assert result == "my_document__final_.pdf"


def test_sanitize_filename_rejects_empty_filename():
    with pytest.raises(ValueError, match="Invalid filename"):
        sanitize_filename("")


def test_validate_upload_accepts_valid_pdf():
    result = validate_upload(
        filename="document.pdf",
        content_type="application/pdf",
        size_bytes=1024,
    )

    assert result == "document.pdf"


def test_validate_upload_accepts_allowed_content_types():
    for content_type in ALLOWED_CONTENT_TYPES:
        result = validate_upload(
            filename="file",
            content_type=content_type,
            size_bytes=100,
        )

        assert result == "file"


def test_validate_upload_rejects_unsupported_content_type():
    with pytest.raises(
        ValueError,
        match="Unsupported file type",
    ):
        validate_upload(
            filename="malware.exe",
            content_type="application/x-msdownload",
            size_bytes=100,
        )


def test_validate_upload_rejects_empty_file():
    with pytest.raises(
        ValueError,
        match="Uploaded file is empty",
    ):
        validate_upload(
            filename="empty.pdf",
            content_type="application/pdf",
            size_bytes=0,
        )


def test_validate_upload_rejects_large_file():
    from app.core.config import settings

    with pytest.raises(
        ValueError,
        match="maximum allowed size",
    ):
        validate_upload(
            filename="large.pdf",
            content_type="application/pdf",
            size_bytes=settings.MAX_UPLOAD_SIZE_BYTES + 1,
        )


def test_generate_storage_key_is_server_controlled():
    key = generate_storage_key(
        service_request_id=42,
        filename="../../document.pdf",
    )

    assert key.startswith("service-requests/42/")
    assert key.endswith("document.pdf")
    assert "../" not in key


def test_checksum_is_sha256(tmp_path: Path):
    content = b"Deepak Stores upload test"

    file_path = tmp_path / "test.txt"
    file_path.write_bytes(content)

    checksum = calculate_checksum(file_path)

    expected = hashlib.sha256(content).hexdigest()

    assert checksum == expected
