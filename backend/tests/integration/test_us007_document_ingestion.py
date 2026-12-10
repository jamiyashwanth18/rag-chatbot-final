"""Background ingestion of uploaded documents: US-007 integration tests, one per
reviewed test case.

Covers an upload returning immediately while ingestion is queued and processed in the
background (AC-019), the admin document list showing a document's status moving through
queued, processing and ready (AC-020), and a document whose processing fails being shown
as failed with a retry that re-enqueues it (AC-021).

Processing is asynchronous in the deployed app, so several tests poll
`GET /admin/documents` for a short time rather than asserting on a single snapshot.
"""

import time

import pytest
from fastapi.testclient import TestClient

TERMINAL_STATUSES = ("ready", "failed")
IN_PROGRESS_STATUSES = ("queued", "processing", "pending")


def _documents(list_response_body: dict | list) -> list:
    """The list of documents from GET /admin/documents, whichever shape it comes in."""
    if isinstance(list_response_body, dict) and "documents" in list_response_body:
        return list_response_body["documents"]
    return list_response_body


def _find_document(admin_client: TestClient, doc_id: str) -> dict | None:
    response = admin_client.get("/admin/documents")
    assert response.status_code == 200, response.text
    docs = _documents(response.json())
    return next((d for d in docs if d.get("id") == doc_id), None)


def _find_document_by_name(admin_client: TestClient, name: str) -> dict | None:
    response = admin_client.get("/admin/documents")
    assert response.status_code == 200, response.text
    docs = _documents(response.json())
    return next((d for d in docs if d.get("name") == name), None)


def _wait_for_status(
    admin_client: TestClient, doc_id: str, wanted: tuple, timeout: float = 30.0
) -> str:
    """Polls GET /admin/documents until the document's status is one of `wanted`."""
    deadline = time.monotonic() + timeout
    last_status = None
    while time.monotonic() < deadline:
        match = _find_document(admin_client, doc_id)
        if match is not None:
            last_status = match.get("status")
            if last_status in wanted:
                return last_status
        time.sleep(0.5)
    pytest.fail(
        f"document {doc_id} never reached one of {wanted} within {timeout}s "
        f"(last status: {last_status})"
    )


def test_tc030_upload_of_supported_document_returns_immediately_and_is_queued(
    admin_client: TestClient,
) -> None:
    before = _find_document_by_name(admin_client, "operations-handbook.pdf")
    assert before is None, "operations-handbook.pdf already exists in the library"

    content = b"%PDF-1.4 " + (b"Operations handbook content. " * 500)

    upload_response = admin_client.post(
        "/documents",
        files={"file": ("operations-handbook.pdf", content, "application/pdf")},
        data=[("roleTeams", "Operations")],
    )

    assert upload_response.status_code in (200, 201, 202), upload_response.text
    created = upload_response.json()
    assert created["name"] == "operations-handbook.pdf"
    assert created["status"] == "queued"

    doc_id = created["id"]
    status = _wait_for_status(admin_client, doc_id, IN_PROGRESS_STATUSES + TERMINAL_STATUSES)
    assert status in ("queued", "processing") or status in TERMINAL_STATUSES


def test_tc032_uploading_an_unsupported_file_type_is_rejected_and_never_queued(
    admin_client: TestClient,
) -> None:
    upload_response = admin_client.post(
        "/documents",
        files={
            "file": (
                "malware-sample.exe",
                b"MZ not a real executable but an unsupported type",
                "application/x-msdownload",
            )
        },
    )

    assert upload_response.status_code == 400, upload_response.text

    match = _find_document_by_name(admin_client, "malware-sample.exe")
    assert match is None, f"malware-sample.exe was unexpectedly listed: {match}"


def test_tc033_document_status_progresses_through_queued_processing_and_ready(
    admin_client: TestClient,
) -> None:
    content = b"%PDF-1.4 " + (b"Quarterly metrics content. " * 300)

    upload_response = admin_client.post(
        "/documents",
        files={"file": ("quarterly-metrics.pdf", content, "application/pdf")},
        data=[("roleTeams", "Sales")],
    )
    assert upload_response.status_code in (200, 201, 202), upload_response.text
    created = upload_response.json()
    assert created["status"] == "queued"

    doc_id = created["id"]
    match = _find_document(admin_client, doc_id)
    assert match is not None
    assert match.get("status") in ("queued", "processing")

    final_status = _wait_for_status(admin_client, doc_id, ("ready",), timeout=30.0)
    assert final_status == "ready"


def test_tc035_a_document_that_fails_processing_is_shown_as_failed(
    admin_client: TestClient,
) -> None:
    before = _find_document_by_name(admin_client, "corrupted-scan.pdf")
    assert before is None, "corrupted-scan.pdf already exists in the library"

    # A broken PDF structure: no %PDF header and no valid content stream, so ingestion
    # cannot parse it.
    content = b"\x00\x01\x02 this is not a valid PDF structure \xff\xfe" * 50

    upload_response = admin_client.post(
        "/documents",
        files={"file": ("corrupted-scan.pdf", content, "application/pdf")},
        data=[("roleTeams", "Operations")],
    )
    assert upload_response.status_code in (200, 201, 202), upload_response.text
    created = upload_response.json()
    assert created["status"] == "queued"

    doc_id = created["id"]
    match = _find_document(admin_client, doc_id)
    assert match is not None
    assert match.get("status") in ("queued", "processing")

    final_status = _wait_for_status(admin_client, doc_id, ("failed",), timeout=30.0)
    assert final_status == "failed"


def test_tc036_retrying_a_failed_document_re_enqueues_it_for_processing(
    admin_client: TestClient,
) -> None:
    # Set up a document that fails processing, as TC-035 does, so this test does not
    # depend on a fixed DOC-9001 the sandbox does not have.
    content = b"\x00\x01\x02 this is not a valid PDF structure \xff\xfe" * 50

    upload_response = admin_client.post(
        "/documents",
        files={"file": ("corrupt-file.pdf", content, "application/pdf")},
        data=[("roleTeams", "Operations")],
    )
    assert upload_response.status_code in (200, 201, 202), upload_response.text
    doc_id = upload_response.json()["id"]

    failed_status = _wait_for_status(admin_client, doc_id, ("failed",), timeout=30.0)
    assert failed_status == "failed"

    match = _find_document(admin_client, doc_id)
    assert match is not None
    assert match.get("status") == "failed"

    retry_response = admin_client.post(f"/admin/documents/{doc_id}/retry")
    assert retry_response.status_code in (200, 202), retry_response.text

    match_after = _find_document(admin_client, doc_id)
    assert match_after is not None
    assert match_after.get("status") in ("queued", "processing")
    assert match_after.get("status") != "failed"


def test_tc037_retrying_a_document_that_does_not_exist_is_rejected(
    admin_client: TestClient,
) -> None:
    missing_id = "DOC-00000"

    match = _find_document(admin_client, missing_id)
    assert match is None, f"document {missing_id} unexpectedly exists: {match}"

    response = admin_client.post(f"/admin/documents/{missing_id}/retry")

    assert response.status_code == 404, response.text
