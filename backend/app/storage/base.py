from abc import ABC, abstractmethod
from pathlib import Path


class StorageBackend(ABC):
    @abstractmethod
    def save(
        self,
        file_path: Path,
        storage_key: str,
    ) -> None:
        """Store a file using the given storage key."""

    @abstractmethod
    def delete(
        self,
        storage_key: str,
    ) -> None:
        """Delete a stored file."""

    @abstractmethod
    def exists(
        self,
        storage_key: str,
    ) -> bool:
        """Check whether a stored file exists."""

    @abstractmethod
    def get_path(
        self,
        storage_key: str,
    ) -> Path:
        """Return the local path for a storage key."""
