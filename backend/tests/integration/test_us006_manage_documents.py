"""Document management (update and delete): US-006 integration tests, one per reviewed
test case.

Covers deleting a document so it disappears from the admin list and its content stops
grounding or being cited in answers (AC-017), and replacing or re-uploading a document so
that answers are grounded in and cite only the latest indexed version once its processing
completes, never mid-processing (AC-018).

`DELETE /admin/documents/{id}` is not yet reflected in `frontend/src/api/openapi.json`
(this sprint builds it alongside the backend); the field names below follow the `id` and
`roleTeams` convention `test_us004_documents.py`, `test_us005_document_tags.py` and
`test_us007_document_ingestion.py` already use for the same document resource, and send a
`title` form field on `POST /documents` to tell a replacement upload from an unrelated
new document, as the test cases' separate "title" and "file" test data imply. Where the
exact shape is uncertain, the test also checks the serialized response text for the words
the case gives, so it still fails if the behaviour is wrong even if a field is named
differently than guessed here.
"""

import secrets
import time
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

NOT_FOUND_MARKERS = (
    "not find",
    "no information",
    "cannot find",
    "could not find",
    "couldn't find",
    "does not appear",
    "not available",
    "no documents",
)

TERMINAL_STATUSES = ("ready", "failed")
IN_PROGRESS_STATUSES = ("queued", "processing", "pending")


def _email(prefix: str) -> str:
    """A fresh address per test: the database may already hold users the app seeded."""
    return f"{prefix}-{uuid4().hex[:12]}@example.com"


def _login(client: TestClient, email: str, pw: str) -> str:
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    return response.json()["token"]


def _signed_in_as(client: TestClient, email: str, pw: str) -> TestClient:
    client.headers["Authorization"] = f"Bearer {_login(client, email, pw)}"
    return client


def _admin_user_id(admin_client: TestClient, email: str) -> str:
    response = admin_client.get("/admin/users")
    assert response.status_code == 200, response.text
    matches = [u for u in response.json() if u.get("email") == email]
    assert matches, f"{email} was not listed by /admin/users"
    return matches[0]["id"]


def _set_teams(admin_client: TestClient, user_id: str, teams: list[str]) -> None:
    response = admin_client.patch(f"/admin/users/{user_id}", json={"roleTeams": teams})
    assert response.status_code == 200, response.text


def _team_member(
    db_session: Session,
    admin_client: TestClient,
    client: TestClient,
    email: str,
    teams: list[str],
) -> TestClient:
    """A user signed in through `client`, with the given email, belonging to `teams`."""
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user_id = _admin_user_id(admin_client, email)
    _set_teams(admin_client, user_id, teams)
    return _signed_in_as(client, email, pw)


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


def _documents_by_title(admin_client: TestClient, title: str) -> list:
    response = admin_client.get("/admin/documents")
    assert response.status_code == 200, response.text
    docs = _documents(response.json())
    return [d for d in docs if d.get("title") == title or d.get("name") == title or title in str(d)]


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


def _upload(
    admin_client: TestClient,
    filename: str,
    content: bytes,
    title: str,
    teams: list[str] | None = None,
    content_type: str = "application/pdf",
):
    """Admin upload, tagged and titled as the case names. Returns the raw response,
    not waited on for processing to finish."""
    data = [("title", title)] + [("roleTeams", team) for team in (teams or [])]
    return admin_client.post(
        "/documents",
        files={"file": (filename, content, content_type)},
        data=data,
    )


def _upload_and_wait_ready(
    admin_client: TestClient,
    filename: str,
    content: bytes,
    title: str,
    teams: list[str] | None = None,
) -> str:
    response = _upload(admin_client, filename, content, title, teams)
    assert response.status_code in (200, 201, 202), response.text
    doc_id = response.json()["id"]
    status = _wait_for_status(admin_client, doc_id, TERMINAL_STATUSES)
    assert status == "ready", f"{title} failed to process: {_find_document(admin_client, doc_id)}"
    return doc_id


def _ask(client: TestClient, question: str) -> dict:
    response = client.post("/chat", json={"question": question})
    assert response.status_code == 200, response.text
    return response.json()


def _cited_names(answer_body: dict) -> list[str]:
    names = []
    for citation in answer_body.get("citations", []):
        for key in ("documentName", "document_name", "title", "name", "filename"):
            if key in citation:
                names.append(str(citation[key]))
    return names


def _mentions(answer_body: dict, text: str) -> bool:
    """Whether `text` appears anywhere in the serialized response (answer or citations)."""
    return text.lower() in str(answer_body).lower()


def _looks_like_not_found(answer_body: dict) -> bool:
    answer_text = str(answer_body.get("answer", "")).lower()
    return any(marker in answer_text for marker in NOT_FOUND_MARKERS)


def test_tc039_deleting_a_document_removes_it_and_its_content_from_retrieval(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    doc_id = _upload_and_wait_ready(
        admin_client,
        "internal-policy.pdf",
        b"Expense limit is $500",
        "Internal Policy",
        teams=["Finance"],
    )

    finance_user = _team_member(db_session, admin_client, client, _email("finance"), ["Finance"])
    before = _ask(finance_user, "What is the expense limit?")
    assert "$500" in before["answer"]
    assert any("Internal Policy" in name for name in _cited_names(before)) or _mentions(
        before, "Internal Policy"
    )

    delete_response = admin_client.delete(f"/admin/documents/{doc_id}")
    assert delete_response.status_code in (200, 204), delete_response.text

    listed = _find_document(admin_client, doc_id)
    assert listed is None, f"Internal Policy still appears after delete: {listed}"

    after = _ask(finance_user, "What is the expense limit?")
    assert _looks_like_not_found(after), after
    assert not any("Internal Policy" in name for name in _cited_names(after))
    assert "$500" not in after["answer"]


def test_tc040_deleting_a_non_existent_document_fails(admin_client: TestClient) -> None:
    response = admin_client.delete("/admin/documents/doc-9999")

    assert response.status_code == 404, response.text
    detail = str(response.json()).lower()
    assert "not found" in detail or "no document" in detail or "does not exist" in detail


def test_tc042_non_admin_cannot_delete_a_document(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    doc_id = _upload_and_wait_ready(
        admin_client,
        "incident-runbook.pdf",
        b"Call the on-call engineer first",
        "Incident Runbook",
        teams=["Ops"],
    )

    dave = _team_member(db_session, admin_client, client, "dave.ops@example.com", ["Ops"])

    response = dave.delete(f"/admin/documents/{doc_id}")
    assert response.status_code == 403, response.text

    listed = _find_document(admin_client, doc_id)
    assert listed is not None, "Incident Runbook was removed by a non-admin's request"


def test_tc043_reuploaded_document_grounds_and_is_cited_after_processing(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_and_wait_ready(
        admin_client,
        "policy-v1.pdf",
        b"Refund window is 30 days",
        "Refund Policy",
        teams=["Finance"],
    )

    finance_user = _team_member(db_session, admin_client, client, _email("finance"), ["Finance"])
    before = _ask(finance_user, "What is the refund window?")
    assert "30 days" in before["answer"]
    assert any("Refund Policy" in name for name in _cited_names(before)) or _mentions(
        before, "Refund Policy"
    )

    _upload_and_wait_ready(
        admin_client,
        "policy-v2.pdf",
        b"Refund window is 45 days",
        "Refund Policy",
        teams=["Finance"],
    )

    after = _ask(finance_user, "What is the refund window?")
    assert "45 days" in after["answer"]
    assert "30 days" not in after["answer"]
    assert any("Refund Policy" in name for name in _cited_names(after)) or _mentions(
        after, "Refund Policy"
    )


def test_tc044_replacement_in_progress_does_not_interrupt_grounding_on_prior_version(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_and_wait_ready(
        admin_client,
        "hr-policy-v1.pdf",
        b"Annual leave is 20 days",
        "HR Policy",
        teams=["HR"],
    )

    hr_user = _team_member(db_session, admin_client, client, _email("hr"), ["HR"])
    before = _ask(hr_user, "How many annual leave days?")
    assert "20 days" in before["answer"]
    assert any("HR Policy" in name for name in _cited_names(before)) or _mentions(
        before, "HR Policy"
    )

    v2_response = _upload(
        admin_client,
        "hr-policy-v2.pdf",
        b"Annual leave is 25 days",
        "HR Policy",
        teams=["HR"],
    )
    assert v2_response.status_code in (200, 201, 202), v2_response.text
    v2_body = v2_response.json()
    assert v2_body["status"] == "queued"
    v2_id = v2_body["id"]

    match = _find_document(admin_client, v2_id)
    assert match is not None
    assert match.get("status") in IN_PROGRESS_STATUSES, (
        f"replacement unexpectedly already finished processing: {match}"
    )

    during = _ask(hr_user, "How many annual leave days?")
    assert "20 days" in during["answer"]
    assert any("HR Policy" in name for name in _cited_names(during)) or _mentions(
        during, "HR Policy"
    )


def test_tc045_invalid_replacement_file_is_rejected_and_original_keeps_grounding(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_and_wait_ready(
        admin_client,
        "safety-guide-v1.pdf",
        b"Max load is 200kg",
        "Safety Guide",
        teams=["Ops"],
    )

    invalid_response = admin_client.post(
        "/documents",
        files={
            "file": (
                "safety-guide-v2.exe",
                b"MZ not a real executable but an unsupported type",
                "application/x-msdownload",
            )
        },
        data=[("title", "Safety Guide"), ("roleTeams", "Ops")],
    )
    assert invalid_response.status_code == 400, invalid_response.text

    matches = _documents_by_title(admin_client, "Safety Guide")
    assert len(matches) == 1, f"an invalid replacement unexpectedly created a document: {matches}"

    ops_user = _team_member(db_session, admin_client, client, _email("ops"), ["Ops"])
    answer = _ask(ops_user, "What is the max load?")
    assert "200kg" in answer["answer"]
    assert any("Safety Guide" in name for name in _cited_names(answer)) or _mentions(
        answer, "Safety Guide"
    )


def test_tc047_non_admin_cannot_upload_a_replacement_document(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_and_wait_ready(
        admin_client,
        "price-list-v1.pdf",
        b"Standard price is $100",
        "Price List",
        teams=["Sales"],
    )

    erin = _team_member(db_session, admin_client, client, "erin.sales@example.com", ["Sales"])

    replace_response = erin.post(
        "/documents",
        files={"file": ("price-list-v2.pdf", b"Standard price is $120", "application/pdf")},
        data=[("title", "Price List"), ("roleTeams", "Sales")],
    )
    assert replace_response.status_code == 403, replace_response.text

    answer = _ask(erin, "What is the standard price?")
    assert "$100" in answer["answer"]
    assert any("Price List" in name for name in _cited_names(answer)) or _mentions(
        answer, "Price List"
    )
