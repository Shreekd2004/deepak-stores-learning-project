"""add service_details to service_requests

Revision ID: d3f0a1b2c3d4
Revises: 9c7e74e346ca
Create Date: 2026-08-27 00:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "d3f0a1b2c3d4"
down_revision: str | Sequence[str] | None = "9c7e74e346ca"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "service_requests",
        sa.Column("service_details", sa.JSON(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("service_requests", "service_details")
