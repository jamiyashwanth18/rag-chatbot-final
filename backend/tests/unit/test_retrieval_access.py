"""Unit tests for retrieval filtering by role/team membership (US-003: AC-008, AC-009,
AC-010).

A throwaway in-memory SQLite database for `user_role_team_names` (no Alembic needed),
and plain data for the eligibility checks that do not need a database at all.
"""

from collections.abc import Iterator
from dataclasses import dataclass
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.database import Base
from app.services import (
    filter_eligible_documents,
    is_document_eligible,
    set_role_team_memberships,
    user_role_team_names,
)


@dataclass
class _Doc:
    name: str
    role_teams: list[str]


def test_ac008_a_document_sharing_the_users_team_is_eligible() -> None:
    assert is_document_eligible(["Sales"], ["Sales"]) is True


def test_ac008_a_document_tagged_to_several_teams_is_eligible_through_any_one_overlap() -> None:
    # Liam belongs to Sales and Ops; doc-503 is tagged to Ops and Legal (TC-012).
    assert is_document_eligible(["Ops", "Legal"], ["Sales", "Ops"]) is True


def test_ac009_a_document_tagged_only_to_a_team_the_user_is_outside_of_is_not_eligible() -> None:
    # Maria belongs only to Sales; doc-602 is tagged only to Finance (TC-013).
    assert is_document_eligible(["Finance"], ["Sales"]) is False


def test_ac009_an_untagged_document_is_never_eligible() -> None:
    assert is_document_eligible([], ["Sales", "Finance"]) is False


def test_ac008_filter_eligible_documents_keeps_only_the_eligible_ones() -> None:
    sales_doc = _Doc("Q3 Sales Report.pdf", ["Sales"])
    finance_doc = _Doc("Finance Forecast.pdf", ["Finance"])

    kept = filter_eligible_documents([sales_doc, finance_doc], ["Sales"])

    assert kept == [sales_doc]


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


def test_ac010_user_role_team_names_reflects_a_grant_made_in_the_same_session(
    session: Session,
) -> None:
    user = _user(session)
    set_role_team_memberships(session, user, ["Sales"])
    session.commit()
    assert user_role_team_names(session, user.id) == {"Sales"}

    set_role_team_memberships(session, user, ["Sales", "Finance"])
    session.commit()

    # No re-login, no cached relationship: the very next read sees the new grant
    # (TC-018), exactly as the next question on an already open session must.
    assert user_role_team_names(session, user.id) == {"Sales", "Finance"}


def test_ac010_user_role_team_names_reflects_a_revoke_made_in_the_same_session(
    session: Session,
) -> None:
    user = _user(session)
    set_role_team_memberships(session, user, ["Sales", "Finance"])
    session.commit()

    set_role_team_memberships(session, user, ["Sales"])
    session.commit()

    # TC-019: the revoke takes effect on the very next read, same session, no re-login.
    assert user_role_team_names(session, user.id) == {"Sales"}
