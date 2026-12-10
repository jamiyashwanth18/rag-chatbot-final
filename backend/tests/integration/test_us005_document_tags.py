"""Document role/team tagging: US-005 integration tests, one per reviewed test case.

Covers an admin assigning role/team tags to an uploaded document through
`PATCH /admin/documents/{id}` (AC-014), an untagged document staying unretrievable by a
non-admin user until it is tagged (AC-015), and updated tags taking effect on later
queries (AC-016).

`PATCH /admin/documents/{id}` is not yet reflected in `frontend/src/api/openapi.json`
(the sprint that builds it runs alongside this one); the field names below follow the
`roleTeams` convention `test_role_team_access.py` and `test_us004_documents.py` already
use for the same document and user resources. Where the exact shape of a not-yet-built
response is uncertain (the wording of the "not found" answer, the exact citation field
name, the exact "invalid role" error shape), the test also checks the serialized
response text for the words the case gives, so it still fails if the behaviour is wrong
even if a field is named differently than guessed here.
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


def _email(prefix: str) -> str:
    """A fresh address per test: the database may already hold users the app seeded."""
    return f"{prefix}-{uuid4().hex[:12]}@example.com"


def _new_member(db_session: Session, prefix: str) -> tuple[str, str]:
    """A fresh normal user with no team membership yet. Returns (email, password)."""
    email = _email(prefix)
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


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
    users = response.json()
    matches = [u for u in users if u.get("email") == email]
    assert matches, f"{email} was not listed by /admin/users"
    return matches[0]["id"]


def _set_teams(admin_client: TestClient, user_id: str, teams: list[str]) -> None:
    response = admin_client.patch(f"/admin/users/{user_id}", json={"roleTeams": teams})
    assert response.status_code == 200, response.text
    assert sorted(response.json()["roleTeams"]) == sorted(teams)


def _member_with_teams(
    db_session: Session, admin_client: TestClient, client: TestClient, prefix: str, teams: list[str]
) -> TestClient:
    """A user signed in through `client`, belonging to exactly `teams`."""
    email, pw = _new_member(db_session, prefix)
    user_id = _admin_user_id(admin_client, email)
    _set_teams(admin_client, user_id, teams)
    return _signed_in_as(client, email, pw)


def _upload_document(
    admin_client: TestClient, filename: str, text: str, teams: list[str] | None = None
) -> str:
    """Admin upload of a document, tagged to `teams` if given, waited on until ingestion
    finishes."""
    response = admin_client.post(
        "/documents",
        files={"file": (filename, text.encode("utf-8"), "application/pdf")},
        data=[("roleTeams", team) for team in (teams or [])],
    )
    assert response.status_code in (200, 201, 202), response.text
    doc_id = response.json()["id"]
    _wait_until_ingested(admin_client, doc_id)
    return doc_id


def _wait_until_ingested(admin_client: TestClient, doc_id: str, timeout: float = 30.0) -> None:
    deadline = time.monotonic() + timeout
    last_status = None
    while time.monotonic() < deadline:
        response = admin_client.get("/admin/documents")
        assert response.status_code == 200, response.text
        docs = _documents(response.json())
        match = next((d for d in docs if d.get("id") == doc_id), None)
        if match is not None:
            last_status = match.get("status")
            if last_status not in ("queued", "processing", "pending"):
                assert last_status != "failed", f"document {doc_id} failed to ingest: {match}"
                return
        time.sleep(0.5)
    pytest.fail(
        f"document {doc_id} did not finish ingestion within {timeout}s (last status: {last_status})"
    )


def _documents(list_response_body: dict | list) -> list:
    """The list of documents from GET /admin/documents, whichever shape it comes in."""
    if isinstance(list_response_body, dict) and "documents" in list_response_body:
        return list_response_body["documents"]
    return list_response_body


def _find_document(admin_client: TestClient, doc_id: str) -> dict:
    response = admin_client.get("/admin/documents")
    assert response.status_code == 200, response.text
    docs = _documents(response.json())
    match = next((d for d in docs if d.get("id") == doc_id), None)
    assert match is not None, f"document {doc_id} was not listed: {docs}"
    return match


def _tags_of(document: dict) -> list:
    for key in ("roleTeams", "roles", "tags"):
        if key in document:
            return document[key]
    return []


def _tag_document(admin_client: TestClient, doc_id: str, roles: list[str]):
    return admin_client.patch(f"/admin/documents/{doc_id}", json={"roleTeams": roles})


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


def test_tc048_admin_assigns_a_role_tag_and_it_is_saved(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    doc_id = _upload_document(
        admin_client,
        "Benefits-Guide.pdf",
        "Employees accrue 20 days of annual leave per year under the annual leave policy.",
        teams=[],
    )

    patch_response = _tag_document(admin_client, doc_id, ["HR"])
    assert patch_response.status_code == 200, patch_response.text
    assert sorted(_tags_of(patch_response.json())) == ["HR"]

    listed = _find_document(admin_client, doc_id)
    assert listed.get("name") == "Benefits-Guide.pdf"
    assert sorted(_tags_of(listed)) == ["HR"]

    dana = _member_with_teams(db_session, admin_client, client, "dana", ["HR"])
    body = _ask(dana, "What is the annual leave policy?")

    assert "20 days" in body["answer"]
    assert any("Benefits-Guide.pdf" in name for name in _cited_names(body)) or _mentions(
        body, "Benefits-Guide.pdf"
    )


def test_tc049_non_admin_cannot_assign_tags_to_a_document(
    client: TestClient, admin_client: TestClient, auth_client: TestClient
) -> None:
    doc_id = _upload_document(
        admin_client,
        "Benefits-Guide.pdf",
        "Employees accrue 20 days of annual leave per year under the annual leave policy.",
        teams=[],
    )

    response = auth_client.patch(f"/admin/documents/{doc_id}", json={"roleTeams": ["HR"]})
    assert response.status_code == 403

    listed = _find_document(admin_client, doc_id)
    assert _tags_of(listed) == []


def test_tc051_tag_also_excludes_non_matching_roles(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_document(
        admin_client,
        "Benefits-Guide.pdf",
        "Employees accrue 20 days of annual leave per year under the annual leave policy.",
        teams=["HR"],
    )

    omar = _member_with_teams(db_session, admin_client, client, "omar", ["IT"])
    body = _ask(omar, "What is the annual leave policy?")

    assert _looks_like_not_found(body), body
    assert not any("Benefits-Guide.pdf" in name for name in _cited_names(body))
    assert "Benefits-Guide.pdf" not in str(body)
    assert "20 days" not in body["answer"]


def test_tc052_untagged_document_is_not_retrievable_by_a_non_admin_user(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _upload_document(
        admin_client,
        "Payroll-FAQ.pdf",
        "The payroll schedule pays employees on the last business day of each month.",
        teams=[],
    )

    dana = _member_with_teams(db_session, admin_client, client, "dana", ["HR"])
    body = _ask(dana, "What is the payroll schedule?")

    assert _looks_like_not_found(body), body
    assert not any("Payroll-FAQ.pdf" in name for name in _cited_names(body))
    assert "Payroll-FAQ.pdf" not in str(body)


def test_tc054_document_becomes_retrievable_once_tagged(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    doc_id = _upload_document(
        admin_client,
        "Payroll-FAQ.pdf",
        "The payroll schedule pays employees on the last business day of each month.",
        teams=[],
    )

    dana = _member_with_teams(db_session, admin_client, client, "dana", ["HR"])
    before = _ask(dana, "What is the payroll schedule?")
    assert _looks_like_not_found(before), before

    patch_response = _tag_document(admin_client, doc_id, ["HR"])
    assert patch_response.status_code == 200, patch_response.text
    assert sorted(_tags_of(patch_response.json())) == ["HR"]

    after = _ask(dana, "What is the payroll schedule?")
    assert "last business day" in after["answer"]
    assert any("Payroll-FAQ.pdf" in name for name in _cited_names(after)) or _mentions(
        after, "Payroll-FAQ.pdf"
    )


def test_tc055_updated_tags_are_respected_by_subsequent_queries(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    doc_id = _upload_document(
        admin_client,
        "Expense-Policy.pdf",
        "The expense reimbursement process requires a manager-approved receipt within 30 days.",
        teams=["Finance"],
    )

    liam = _member_with_teams(db_session, admin_client, client, "liam", ["Finance"])
    nina = _member_with_teams(db_session, admin_client, client, "nina", ["Legal"])

    before = _ask(liam, "What is the expense reimbursement process?")
    assert "manager-approved receipt" in before["answer"]
    assert any("Expense-Policy.pdf" in name for name in _cited_names(before)) or _mentions(
        before, "Expense-Policy.pdf"
    )

    patch_response = _tag_document(admin_client, doc_id, ["Legal"])
    assert patch_response.status_code == 200, patch_response.text
    assert sorted(_tags_of(patch_response.json())) == ["Legal"]

    after_liam = _ask(liam, "What is the expense reimbursement process?")
    assert _looks_like_not_found(after_liam), after_liam
    assert not any("Expense-Policy.pdf" in name for name in _cited_names(after_liam))
    assert "Expense-Policy.pdf" not in str(after_liam)

    after_nina = _ask(nina, "What is the expense reimbursement process?")
    assert "manager-approved receipt" in after_nina["answer"]
    assert any("Expense-Policy.pdf" in name for name in _cited_names(after_nina)) or _mentions(
        after_nina, "Expense-Policy.pdf"
    )


def test_tc057_update_rejects_an_unknown_role_team_tag(
    admin_client: TestClient,
) -> None:
    doc_id = _upload_document(
        admin_client,
        "Expense-Policy.pdf",
        "The expense reimbursement process requires a manager-approved receipt within 30 days.",
        teams=["Finance"],
    )

    response = _tag_document(admin_client, doc_id, ["Astronomy"])
    assert response.status_code == 400, response.text
    detail = str(response.json())
    assert "Astronomy" in detail or "invalid" in detail.lower()

    listed = _find_document(admin_client, doc_id)
    assert sorted(_tags_of(listed)) == ["Finance"]
