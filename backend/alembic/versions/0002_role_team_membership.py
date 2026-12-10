"""Role/team membership: role_teams, user_role_teams, and users.active (US-003).

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_table(
        "role_teams",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
    )
    op.create_table(
        "user_role_teams",
        sa.Column(
            "user_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True, nullable=False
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
    op.drop_table("user_role_teams")
    op.drop_table("role_teams")
    op.drop_column("users", "active")
