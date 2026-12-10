"""SQLAlchemy models: one class per entity in the approved data model."""

from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    # Deactivating a user (PATCH /admin/users/{id}, `active: false`) revokes their
    # active sessions: app.auth.current_user refuses a token for a user whose
    # `active` is now false, even before it expires (AC-010, NFR-004).
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    memberships: Mapped[list["UserRoleTeam"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class RoleTeam(Base):
    """A role/team a user can belong to, and a document can be tagged to."""

    __tablename__ = "role_teams"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)

    memberships: Mapped[list["UserRoleTeam"]] = relationship(
        back_populates="role_team", cascade="all, delete-orphan"
    )


class UserRoleTeam(Base):
    """One user's membership in one role/team (US-003: AC-008, AC-009, AC-010)."""

    __tablename__ = "user_role_teams"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), primary_key=True, nullable=False
    )
    role_team_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("role_teams.id"), primary_key=True, nullable=False
    )

    user: Mapped[User] = relationship(back_populates="memberships")
    role_team: Mapped[RoleTeam] = relationship(back_populates="memberships")
