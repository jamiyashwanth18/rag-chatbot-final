"""Unit tests for session expiry and revocation (US-002: AC-005, AC-006, AC-007).

A throwaway in-memory SQLite database, schema built from the models directly (no
Alembic needed for a unit test): fast, and isolated from the PostgreSQL the
integration tests use.
"""

import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import (
    SESSION_INACTIVITY_LIFETIME,
    USER_ROLE,
    current_session,
    current_user,
    ensure_user,
    find_user,
    issue_token,
)
from app.database import Base


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        yield db


def _user(session: Session):
    email = f"expiry-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(session, email=email, password=pw, role=USER_ROLE)
    session.commit()
    found = find_user(session, email)
    assert found is not None
    return found


def _credentials(tok: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=tok)


def test_ac005_a_fresh_session_is_valid(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)

    assert current_user(_credentials(tok), session).id == user.id


def test_ac005_logging_out_revokes_the_session(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)

    record.revoked = True
    session.commit()

    with pytest.raises(HTTPException) as excinfo:
        current_user(_credentials(tok), session)
    assert excinfo.value.status_code == 401


def test_ac005_logging_out_twice_is_refused_the_second_time(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)
    record.revoked = True
    session.commit()

    with pytest.raises(HTTPException) as excinfo:
        current_session(_credentials(tok), session)
    assert excinfo.value.status_code == 401


def test_ac006_a_session_idle_past_the_inactivity_lifetime_is_refused(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)

    too_long_ago = datetime.now(UTC) - SESSION_INACTIVITY_LIFETIME - timedelta(minutes=1)
    record.last_seen_at = too_long_ago
    record.revoked = False
    session.commit()

    with pytest.raises(HTTPException) as excinfo:
        current_user(_credentials(tok), session)
    assert excinfo.value.status_code == 401


def test_ac006_a_session_used_within_the_inactivity_lifetime_stays_valid(
    session: Session,
) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)

    still_fine = datetime.now(UTC) - SESSION_INACTIVITY_LIFETIME + timedelta(minutes=1)
    record.last_seen_at = still_fine
    session.commit()

    assert current_user(_credentials(tok), session).id == user.id


def test_ac007_deactivating_the_user_invalidates_their_existing_session(
    session: Session,
) -> None:
    user = _user(session)
    tok = issue_token(session, user)

    assert current_user(_credentials(tok), session).id == user.id

    user.active = False
    session.commit()

    with pytest.raises(HTTPException) as excinfo:
        current_user(_credentials(tok), session)
    assert excinfo.value.status_code == 401
