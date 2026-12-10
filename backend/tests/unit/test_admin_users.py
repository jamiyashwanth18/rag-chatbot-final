"""Unit tests for role/team membership management (US-003: AC-010).

A throwaway in-memory SQLite database, schema built from the models directly (no
Alembic needed for a unit test): fast, and isolated from the PostgreSQL the
integration tests use.
"""

from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_user, ensure_user, find_user, issue_token
from app.database import Base
from app.services import role_team_names, set_role_team_memberships


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        yield db


def _user(session: Session):
    email = f"member-{uuid4().hex[:12]}@example.com"
    ensure_user(session, email=email, password=uuid4().hex, role=USER_ROLE)
    session.commit()
    user = find_user(session, email)
    assert user is not None
    return user


def test_ac010_a_new_user_has_no_role_team_membership(session: Session) -> None:
    user = _user(session)

    assert role_team_names(user) == []


def test_ac010_granting_membership_adds_the_named_role_teams(session: Session) -> None:
    user = _user(session)

    set_role_team_memberships(session, user, ["Sales", "Ops"])
    session.commit()

    assert role_team_names(user) == ["Ops", "Sales"]


def test_ac010_removing_a_team_drops_only_that_membership(session: Session) -> None:
    user = _user(session)
    set_role_team_memberships(session, user, ["Sales", "Finance"])
    session.commit()

    set_role_team_memberships(session, user, ["Sales"])
    session.commit()

    assert role_team_names(user) == ["Sales"]


def test_ac010_two_users_can_share_the_same_role_team(session: Session) -> None:
    maria = _user(session)
    liam = _user(session)

    set_role_team_memberships(session, maria, ["Sales"])
    set_role_team_memberships(session, liam, ["Sales", "Ops"])
    session.commit()

    assert role_team_names(maria) == ["Sales"]
    assert role_team_names(liam) == ["Ops", "Sales"]


def test_ac010_deactivating_a_user_revokes_their_existing_session(session: Session) -> None:
    user = _user(session)
    tok = issue_token(session, user)
    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=tok)

    # The token is still valid and the user is still active: the session works.
    assert current_user(credentials, session).id == user.id

    user.active = False
    session.commit()

    with pytest.raises(HTTPException) as excinfo:
        current_user(credentials, session)
    assert excinfo.value.status_code == 401
