"""Document upload and the admin document listing: US-004 integration tests, one per
reviewed test case.

Covers an administrator uploading a PDF, Word (.doc/.docx) or plain-text file and having
it accepted, stored and queued for ingestion (AC-011); an unsupported format being
rejected with a message naming the supported formats (AC-012); and the admin document
list showing each document's name, upload date and processing status (AC-013).

`/documents` and `/admin/documents` are not yet reflected in
`frontend/src/api/openapi.json` (the sprint that builds them runs alongside this one);
the field names below follow the architecture's designed contract
(`docs/sdlc/architecture/api/openapi.yaml`) and the camelCase convention every already
-built endpoint in this API uses, as `test_role_team_access.py` already does for the same
endpoints. Where the exact shape is uncertain, the test also checks the serialized
response text for the words the case gives, so it still fails if the behaviour is wrong
even if a field is named differently than guessed here.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email(prefix: str) -> str:
    """A fresh address per test: the database may already hold users the app seeded."""
    return f"{prefix}-{uuid4().hex[:12]}@example.com"


def _maria(client: TestClient, db_session: Session) -> TestClient:
    """A signed-in, non-administrator user: Maria."""
    email = _email("maria")
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200, login_response.text
    client.headers["Authorization"] = f"Bearer {login_response.json()['token']}"
    return client


def _documents(list_response_body: dict | list) -> list:
    """The list of documents from GET /admin/documents, whichever shape it comes in."""
    if isinstance(list_response_body, dict) and "documents" in list_response_body:
        return list_response_body["documents"]
    return list_response_body


def test_tc058_upload_a_pdf_as_admin_succeeds_and_is_queued(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/documents",
        files={
            "file": (
                "policy-handbook.pdf",
                b"%PDF-1.4 two page policy handbook content",
                "application/pdf",
            )
        },
    )

    assert response.status_code in (200, 201, 202), response.text
    body = response.json()
    assert body["name"] == "policy-handbook.pdf"
    assert body["status"] == "queued"


def test_tc059_upload_a_word_docx_file_succeeds(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/documents",
        files={
            "file": (
                "onboarding-guide.docx",
                b"a valid word document body",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )

    assert response.status_code in (200, 201, 202), response.text
    body = response.json()
    assert body["name"] == "onboarding-guide.docx"
    assert body["status"] == "queued"


def test_tc060_upload_a_plain_text_file_succeeds(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/documents",
        files={
            "file": ("release-notes.txt", b"a valid plain-text release notes body", "text/plain")
        },
    )

    assert response.status_code in (200, 201, 202), response.text
    body = response.json()
    assert body["name"] == "release-notes.txt"
    assert body["status"] == "queued"


def test_tc061_large_upload_returns_immediately_without_waiting_for_ingestion(
    admin_client: TestClient,
) -> None:
    # A large (300-page sized) valid PDF: the upload call must return promptly with the
    # document queued rather than waiting for chunking and indexing to finish.
    large_content = b"%PDF-1.4 " + (b"Annual report page content. " * 20000)

    response = admin_client.post(
        "/documents",
        files={"file": ("annual-report-large.pdf", large_content, "application/pdf")},
    )

    assert response.status_code in (200, 201, 202), response.text
    body = response.json()
    assert body["name"] == "annual-report-large.pdf"
    assert body["status"] == "queued"


def test_tc063_upload_without_authentication_is_rejected(client: TestClient) -> None:
    response = client.post(
        "/documents",
        files={"file": ("policy-handbook.pdf", b"%PDF-1.4 policy handbook", "application/pdf")},
    )

    assert response.status_code == 401


def test_tc064_upload_by_an_authenticated_non_administrator_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    maria = _maria(client, db_session)

    response = maria.post(
        "/documents",
        files={"file": ("policy-handbook.pdf", b"%PDF-1.4 policy handbook", "application/pdf")},
    )

    assert response.status_code == 403


def test_tc065_upload_of_an_unsupported_file_type_is_rejected(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/documents",
        files={
            "file": (
                "virus-sample.exe",
                b"MZ not a real executable but an unsupported type",
                "application/x-msdownload",
            )
        },
    )

    assert response.status_code == 400
    detail = str(response.json())
    assert "PDF" in detail
    assert "Word" in detail
    assert "plain text" in detail


def test_tc067_admin_document_list_shows_name_upload_date_and_status(
    admin_client: TestClient,
) -> None:
    upload_response = admin_client.post(
        "/documents",
        files={
            "file": (
                "policy-handbook.pdf",
                b"%PDF-1.4 two page policy handbook content",
                "application/pdf",
            )
        },
    )
    assert upload_response.status_code in (200, 201, 202), upload_response.text

    list_response = admin_client.get("/admin/documents")
    assert list_response.status_code == 200, list_response.text

    docs = _documents(list_response.json())
    match = next((d for d in docs if d.get("name") == "policy-handbook.pdf"), None)
    assert match is not None, f"policy-handbook.pdf was not listed: {docs}"
    assert match.get("uploadedAt")
    assert match.get("status")


def test_tc068_non_administrator_cannot_view_the_admin_document_list(
    client: TestClient, db_session: Session
) -> None:
    maria = _maria(client, db_session)

    response = maria.get("/admin/documents")

    assert response.status_code == 403
