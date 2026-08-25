from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.time import utc_now
from app.db.database import Base

if TYPE_CHECKING:
    from app.models.service_request import ServiceRequest
    from app.models.user import User


class Upload(Base):
    __tablename__ = "uploads"

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    storage_key: Mapped[str] = mapped_column(
        String(500),
        unique=True,
        nullable=False,
    )

    original_filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    content_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    size_bytes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    checksum: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
    )

    uploaded_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
    )

    service_request_id: Mapped[int | None] = mapped_column(
        ForeignKey("service_requests.id"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=utc_now,
        nullable=False,
    )

    uploader: Mapped["User | None"] = relationship()

    service_request: Mapped["ServiceRequest | None"] = relationship(
        back_populates="uploads",
    )
