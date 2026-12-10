"""Unit tests for document upload logic in app/services.py and app/storage.py
(US-004.1: AC-011, AC-012).

A throwaway in-memory SQLite database (no Alembic needed) and a local storage
directory the test points DOCUMENTS_STORAGE_DIR at, so nothing here touches a real S3
bucket or the project's own document_storage/ folder.
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base
from app.services import DOCUMENT_STATUS_QUEUED, create_document
from app.storage import is_supported_file, store_document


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


def test_ac011_a_supported_pdf_is_accepted() -> None:
    assert is_supported_file("policy-handbook.pdf") is True


def test_ac011_a_supported_word_document_is_accepted() -> None:
    assert is_supported_file("onboarding-guide.docx") is True
    assert is_supported_file("legacy-memo.doc") is True


def test_ac011_a_supported_plain_text_file_is_accepted() -> None:
    assert is_supported_file("release-notes.txt") is True


def test_ac012_an_unsupported_file_type_is_rejected() -> None:
    assert is_supported_file("virus-sample.exe") is False


def test_ac011_creating_a_document_stores_it_queued_with_its_tags(session: Session) -> None:
    document = create_document(
        session, name="policy-handbook.pdf", content=b"%PDF-1.4 ...", role_teams=["Sales"]
    )

    assert document.name == "policy-handbook.pdf"
    assert document.status == DOCUMENT_STATUS_QUEUED
    assert [tag.role_team.name for tag in document.tags] == ["Sales"]


def test_ac012_creating_a_document_with_an_unsupported_type_is_refused(session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        create_document(session, name="virus-sample.exe", content=b"MZ...", role_teams=[])

    assert excinfo.value.status_code == 400
    assert "PDF" in excinfo.value.detail
    assert "Word" in excinfo.value.detail
    assert "plain text" in excinfo.value.detail


def test_ac011_a_rejected_upload_creates_no_document(session: Session) -> None:
    with pytest.raises(HTTPException):
        create_document(session, name="virus-sample.exe", content=b"MZ...", role_teams=[])

    from app.models import Document

    assert session.query(Document).count() == 0


def test_nfr007_the_stored_original_is_encrypted_and_kept_off_the_database(
    tmp_path: Path,
) -> None:
    content = b"the quarterly numbers nobody outside Finance should read in the clear"

    store_document("doc-123", content)

    stored = (tmp_path / "doc-123").read_bytes()
    assert content not in stored
