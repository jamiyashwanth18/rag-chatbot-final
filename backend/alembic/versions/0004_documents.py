"""Documents: a row per upload, and its role/team tags (US-004: AC-011, AC-012, AC-013).

Revision ID: 0004
Revises: 0003
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "documents",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="queued"),
    )
    op.create_table(
        "document_role_teams",
        sa.Column(
            "document_id",
            sa.String(36),
            sa.ForeignKey("documents.id"),
            primary_key=True,
            nullable=False,
        ),
        sa.Column(
            "role_team_id",
            sa.String(36),
            sa.ForeignKey("role_teams.id"),
            primary_key=True,
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("document_role_teams")
    op.drop_table("documents")
