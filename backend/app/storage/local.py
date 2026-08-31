from pathlib import Path

from app.core.config import BASE_DIR, settings
from app.storage.base import StorageBackend


class LocalStorage(StorageBackend):
    def __init__(
        self,
        base_dir: Path | None = None,
    ):
        self.base_dir = base_dir or BASE_DIR / settings.UPLOAD_DIR

        self.base_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

    def _resolve_path(
        self,
        storage_key: str,
    ) -> Path:
        path = (self.base_dir / storage_key).resolve()

        if not path.is_relative_to(self.base_dir.resolve()):
            raise ValueError("Invalid storage key")

        return path

    def save(
        self,
        file_path: Path,
        storage_key: str,
    ) -> None:
        destination = self._resolve_path(storage_key)

        destination.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        destination.write_bytes(file_path.read_bytes())

    def delete(
        self,
        storage_key: str,
    ) -> None:
        path = self._resolve_path(storage_key)

        if path.exists():
            path.unlink()

    def exists(
        self,
        storage_key: str,
    ) -> bool:
        return self._resolve_path(storage_key).exists()

    def get_path(
        self,
        storage_key: str,
    ) -> Path:
        return self._resolve_path(storage_key)
