"""SQLAlchemy models: one class per entity in the approved data model."""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String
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


class UserSession(Base):
    """One issued session (one sign-in), US-002: AC-005, AC-006, AC-007.

    `id` is the token's `jti` claim, so a bearer token names the row that decides
    whether it still grants access: `revoked` (sign-out, AC-005), `last_seen_at`
    older than the configured inactivity lifetime (AC-006, app.auth), or its owning
    user's `active` turned false (AC-007, checked alongside this row).
    """

    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class Document(Base):
    """One uploaded document (US-004: AC-011, AC-012, AC-013).

    The original file itself is never stored here: `id` is the key `app.storage` keeps
    it encrypted under, separate from this database (NFR-007). `status` starts
    "queued" (upload enqueues ingestion in the background rather than waiting for it,
    NFR-008) and moves through "processing" to "ready" or "failed" as app.ingestion
    works through it in the background (US-007: AC-019, AC-020); a "failed" document
    can be moved back to "queued" by POST /admin/documents/{id}/retry (AC-021).
    """

    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="queued")

    tags: Mapped[list["DocumentRoleTeam"]] = relationship(
        back_populates="document", cascade="all, delete-orphan"
    )


class DocumentRoleTeam(Base):
    """One role/team tag on one document (US-003): who may retrieve it."""

    __tablename__ = "document_role_teams"

    document_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("documents.id"), primary_key=True, nullable=False
    )
    role_team_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("role_teams.id"), primary_key=True, nullable=False
    )

    document: Mapped[Document] = relationship(back_populates="tags")
    role_team: Mapped[RoleTeam] = relationship()
