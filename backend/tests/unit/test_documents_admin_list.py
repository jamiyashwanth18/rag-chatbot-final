"""Unit tests for the admin document listing logic in app/services.py (US-004.2:
AC-013).
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base
from app.services import create_document, document_role_team_names


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        yield db


@pytest.fixture(autouse=True)
def _storage_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DOCUMENTS_STORAGE_DIR", str(tmp_path))
    monkeypatch.delenv("DOCUMENTS_S3_BUCKET", raising=False)
    monkeypatch.delenv("REDIS_URL", raising=False)


def test_ac013_a_document_carries_its_name_upload_date_and_status(session: Session) -> None:
    document = create_document(
        session, name="policy-handbook.pdf", content=b"...", role_teams=["Sales"]
    )

    assert document.name == "policy-handbook.pdf"
    assert document.uploaded_at is not None
    assert document.status == "queued"


def test_ac013_document_role_team_names_reflects_every_tag_sorted(session: Session) -> None:
    document = create_document(
        session, name="onboarding-guide.docx", content=b"...", role_teams=["Legal", "Sales"]
    )

    assert document_role_team_names(document) == ["Legal", "Sales"]


def test_ac013_an_untagged_document_carries_no_role_teams(session: Session) -> None:
    document = create_document(session, name="release-notes.txt", content=b"...", role_teams=[])

    assert document_role_team_names(document) == []
