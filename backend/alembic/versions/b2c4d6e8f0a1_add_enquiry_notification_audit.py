"""add enquiry notification audit

Revision ID: b2c4d6e8f0a1
Revises: a199c8d655f5
Create Date: 2026-09-01 12:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b2c4d6e8f0a1"
down_revision: str | Sequence[str] | None = "a199c8d655f5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        "notification_audits",
        sa.Column("enquiry_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        None,
        "notification_audits",
        "enquiries",
        ["enquiry_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(
        "notification_audits_enquiry_id_fkey",
        "notification_audits",
        type_="foreignkey",
    )
    op.drop_column("notification_audits", "enquiry_id")
