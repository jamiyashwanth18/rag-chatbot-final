"""Unit tests for saving a document's role/team tags (US-005: AC-014, AC-015, AC-016)
and for background ingestion status and retry (US-007: AC-019, AC-020, AC-021).
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base
from app.errors import DOCUMENT_NOT_FOUND
from app.ingestion import (
    DOCUMENT_STATUS_FAILED,
    DOCUMENT_STATUS_READY,
    parse_document,
    process_document,
)
from app.models import Document, RoleTeam
from app.services import (
    DOCUMENT_STATUS_QUEUED,
    create_document,
    document_role_team_names,
    filter_eligible_documents,
    remove_document,
    retry_ingestion,
    set_document_role_teams,
)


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


def _role_team(session: Session, name: str) -> RoleTeam:
    role_team = RoleTeam(id=f"rt-{name}", name=name)
    session.add(role_team)
    session.flush()
    return role_team


def _valid_pdf_bytes() -> bytes:
    from io import BytesIO

    from pypdf import PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    buffer = BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def test_ac014_assigns_tags_to_an_untagged_document(session: Session) -> None:
    _role_team(session, "HR")
    document = create_document(session, name="Benefits-Guide.pdf", content=b"...", role_teams=[])
    assert document_role_team_names(document) == []

    set_document_role_teams(session, document, ["HR"])
    session.commit()
    session.refresh(document)

    assert document_role_team_names(document) == ["HR"]


def test_ac016_replaces_the_old_tags_with_the_new_set(session: Session) -> None:
    _role_team(session, "Finance")
    _role_team(session, "Legal")
    document = create_document(
        session, name="Expense-Policy.pdf", content=b"...", role_teams=["Finance"]
    )
    assert document_role_team_names(document) == ["Finance"]

    set_document_role_teams(session, document, ["Legal"])
    session.commit()
    session.refresh(document)

    # The old tag no longer applies: Finance loses access, Legal gains it (TC-055).
    assert document_role_team_names(document) == ["Legal"]
    assert filter_eligible_documents([document], ["Finance"]) == []
    assert filter_eligible_documents([document], ["Legal"]) == [document]


def test_ac016_rejects_an_unknown_role_team_and_leaves_tags_unchanged(session: Session) -> None:
    _role_team(session, "Finance")
    document = create_document(
        session, name="Expense-Policy.pdf", content=b"...", role_teams=["Finance"]
    )

    with pytest.raises(HTTPException) as excinfo:
        set_document_role_teams(session, document, ["Astronomy"])
    assert excinfo.value.status_code == 400

    session.refresh(document)
    assert document_role_team_names(document) == ["Finance"]


def test_ac015_an_untagged_document_is_excluded_from_every_users_retrieval(
    session: Session,
) -> None:
    document = create_document(session, name="Payroll-FAQ.pdf", content=b"...", role_teams=[])

    assert filter_eligible_documents([document], ["HR"]) == []
    assert filter_eligible_documents([document], []) == []


def test_ac014_an_empty_tag_list_untags_the_document(session: Session) -> None:
    _role_team(session, "HR")
    document = create_document(
        session, name="Benefits-Guide.pdf", content=b"...", role_teams=["HR"]
    )

    set_document_role_teams(session, document, [])
    session.commit()
    session.refresh(document)

    assert document_role_team_names(document) == []


# --- Background ingestion: status progression and retry (US-007: AC-019, AC-020,
# AC-021) -------------------------------------------------------------------------


def test_ac019_parse_document_accepts_a_readable_plain_text_file() -> None:
    assert parse_document("release-notes.txt", b"a valid plain-text body") is True


def test_ac019_parse_document_accepts_a_readable_pdf() -> None:
    from io import BytesIO

    from pypdf import PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    buffer = BytesIO()
    writer.write(buffer)

    assert parse_document("quarterly-metrics.pdf", buffer.getvalue()) is True


def test_ac021_parse_document_rejects_a_corrupted_pdf() -> None:
    assert parse_document("corrupted-scan.pdf", b"not actually a pdf structure") is False


def test_ac020_process_document_moves_a_valid_upload_to_ready(session: Session) -> None:
    document = create_document(
        session, name="quarterly-metrics.pdf", content=b"a readable plain body", role_teams=[]
    )
    assert document.status == DOCUMENT_STATUS_QUEUED

    process_document(session, document)

    assert document.status == DOCUMENT_STATUS_READY


def test_ac021_process_document_marks_a_corrupted_file_as_failed(session: Session) -> None:
    document = create_document(
        session, name="corrupted-scan.pdf", content=b"not actually a pdf structure", role_teams=[]
    )

    process_document(session, document)

    assert document.status == DOCUMENT_STATUS_FAILED


def test_ac021_retry_ingestion_moves_a_failed_document_out_of_failed(session: Session) -> None:
    document = create_document(
        session, name="corrupt-file.pdf", content=b"not actually a pdf structure", role_teams=[]
    )
    process_document(session, document)
    assert document.status == DOCUMENT_STATUS_FAILED

    retried = retry_ingestion(session, document.id)

    assert retried.status in (DOCUMENT_STATUS_QUEUED, "processing")


def test_ac021_retry_ingestion_rejects_an_unknown_document_id(session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        retry_ingestion(session, "DOC-00000")

    assert excinfo.value.status_code == DOCUMENT_NOT_FOUND.status_code


# --- Delete (US-006: AC-017) ------------------------------------------------------


def test_ac017_deletes_a_document_and_its_tags(session: Session) -> None:
    _role_team(session, "Finance")
    document = create_document(
        session, name="Internal-Policy.pdf", content=b"...", role_teams=["Finance"]
    )
    document_id = document.id

    remove_document(session, document_id)

    assert session.get(Document, document_id) is None


def test_ac017_deleting_an_unknown_document_is_rejected(session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        remove_document(session, "doc-9999")

    assert excinfo.value.status_code == DOCUMENT_NOT_FOUND.status_code


def test_ac017_deleting_one_document_leaves_the_rest_of_the_library_unaffected(
    session: Session,
) -> None:
    _role_team(session, "Ops")
    kept = create_document(session, name="Incident-Runbook.pdf", content=b"...", role_teams=["Ops"])
    other = create_document(session, name="Other-Doc.pdf", content=b"...", role_teams=["Ops"])

    remove_document(session, other.id)

    session.refresh(kept)
    assert session.get(Document, kept.id) is not None
    assert document_role_team_names(kept) == ["Ops"]


# --- Replace/re-upload grounds on the latest version (US-006: AC-018) ------------


def test_ac018_a_processed_replacement_supersedes_the_earlier_version(session: Session) -> None:
    _role_team(session, "Finance")
    original = create_document(
        session, name="Refund-Policy.pdf", content=_valid_pdf_bytes(), role_teams=[]
    )
    process_document(session, original)
    assert original.status == DOCUMENT_STATUS_READY

    replacement = create_document(
        session, name="Refund-Policy.pdf", content=_valid_pdf_bytes(), role_teams=[]
    )
    process_document(session, replacement)

    assert replacement.status == DOCUMENT_STATUS_READY
    assert session.get(Document, original.id) is None
    assert session.get(Document, replacement.id) is not None


def test_ac018_a_replacement_still_queued_or_processing_leaves_the_prior_version(
    session: Session,
) -> None:
    original = create_document(
        session, name="HR-Policy.pdf", content=_valid_pdf_bytes(), role_teams=[]
    )
    process_document(session, original)
    assert original.status == DOCUMENT_STATUS_READY

    replacement = create_document(
        session, name="HR-Policy.pdf", content=_valid_pdf_bytes(), role_teams=[]
    )

    # Still queued: the replacement has not finished processing, so the prior
    # version must not be touched yet (TC-044).
    assert replacement.status == DOCUMENT_STATUS_QUEUED
    assert session.get(Document, original.id) is not None


def test_ac018_a_replacement_that_fails_processing_never_supersedes_the_original(
    session: Session,
) -> None:
    original = create_document(
        session, name="Safety-Guide.pdf", content=_valid_pdf_bytes(), role_teams=[]
    )
    process_document(session, original)
    assert original.status == DOCUMENT_STATUS_READY

    replacement = create_document(
        session, name="Safety-Guide.pdf", content=b"not actually a pdf structure", role_teams=[]
    )
    process_document(session, replacement)

    assert replacement.status == DOCUMENT_STATUS_FAILED
    assert session.get(Document, original.id) is not None
