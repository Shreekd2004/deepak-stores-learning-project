from pathlib import Path

from app.core.config import BASE_DIR, settings


class LocalStorage:
    def _resolve_path(self, storage_key: str) -> Path:
        root = (BASE_DIR / settings.UPLOAD_DIR).resolve()
        path = (root / storage_key).resolve()

        if root not in path.parents and path != root:
            raise ValueError("Invalid storage key")

        return path

    def save(self, file_path: Path, storage_key: str) -> Path:
        destination = self._resolve_path(storage_key)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(file_path.read_bytes())
        return destination

    def delete(self, storage_key: str) -> None:
        path = self._resolve_path(storage_key)

        if path.exists():
            path.unlink()

    def get_path(self, storage_key: str) -> Path:
        return self._resolve_path(storage_key)
