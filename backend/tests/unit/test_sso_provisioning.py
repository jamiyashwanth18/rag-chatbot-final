"""Unit tests for app.services.provision_sso_user (AC-003, AC-004).

A throwaway in-memory SQLite database, schema built from the models directly (no
Alembic needed for a unit test): fast, and isolated from the PostgreSQL the
integration tests use.
"""

from collections.abc import Iterator
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, verify_password
from app.database import Base
from app.services import provision_sso_user


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        yield db


def _email() -> str:
    return f"sso-{uuid4().hex[:12]}@example.com"


def test_ac003_provisions_a_new_user_for_a_first_time_sso_email(session: Session) -> None:
    email = _email()

    user = provision_sso_user(session, email)

    assert user.email == email
    assert user.role == USER_ROLE


def test_ac004_a_provisioned_sso_user_has_only_a_password_hash_never_a_plain_password(
    session: Session,
) -> None:
    user = provision_sso_user(session, _email())

    assert user.password_hash
    assert not verify_password("", user.password_hash)


def test_ac003_matches_the_existing_user_on_a_later_sso_sign_in(session: Session) -> None:
    email = _email()

    first = provision_sso_user(session, email)
    second = provision_sso_user(session, email)

    assert first.id == second.id
