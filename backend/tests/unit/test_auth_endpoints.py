"""Unit tests for the POST /auth/logout and GET /auth/me route bodies
(US-002: AC-005, AC-006, AC-007), called directly rather than through the ASGI stack:
the dependencies (`current_session`, `current_user`) are already covered by
test_session_expiry.py, so these only check what the route bodies themselves do once
FastAPI has already resolved those dependencies.
"""

import secrets
from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_session, current_user, ensure_user, find_user, issue_token
from app.database import Base
from app.routers.auth import logout, me


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        yield db


def _user(session: Session):
    email = f"endpoint-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(session, email=email, password=pw, role=USER_ROLE)
    session.commit()
    found = find_user(session, email)
    assert found is not None
    return found


def _credentials(tok: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=tok)


def test_ac005_logout_revokes_the_session_and_confirms_it(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)

    response = logout(record, session)

    assert response.revoked is True
    assert record.revoked is True


def test_ac005_a_revoked_session_can_no_longer_reach_me(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    record = current_session(_credentials(tok), session)
    logout(record, session)

    with pytest.raises(HTTPException) as excinfo:
        current_user(_credentials(tok), session)
    assert excinfo.value.status_code == 401


def test_ac007_me_reports_the_signed_in_users_profile_and_role_teams(session: Session) -> None:
    user = _user(session)

    response = me(user)

    assert response.id == user.id
    assert response.email == user.email
    assert response.role == user.role
    assert response.role_teams == []
