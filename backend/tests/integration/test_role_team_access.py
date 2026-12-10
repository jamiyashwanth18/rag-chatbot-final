"""Role/team membership governs document access: US-003 integration tests.

Each test here follows one reviewed test case (its ID is in the test's name) and
exercises three endpoints together: an admin's `/documents` upload (to tag a document
to one or more teams), `/admin/users` (to read and change a user's role/team
membership) and `/chat` (to ask a question and read its grounded, cited answer).

`/documents`, `/admin/documents` and `/chat` are not yet reflected in
`frontend/src/api/openapi.json` (the sprint that builds them runs alongside this one);
the field names below follow the architecture's designed contract
(`docs/sdlc/architecture/api/openapi.yaml`) and the camelCase convention every already
-built endpoint in this API uses. Where the exact shape of a not-yet-built response is
uncertain (the wording of the "not found" answer, the exact citation field name), the
test checks the serialized response text for the words the case gives, so the test
still fails if the behaviour is wrong even if a field is named differently than
guessed here.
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


def _upload_document(admin_client: TestClient, filename: str, text: str, teams: list[str]) -> str:
    """Admin upload of a document tagged to `teams`, waited on until ingestion finishes."""
    response = admin_client.post(
        "/documents",
        files={"file": (filename, text.encode("utf-8"), "application/pdf")},
        data=[("roleTeams", team) for team in teams],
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
        body = response.json()
        docs = body["documents"] if isinstance(body, dict) and "documents" in body else body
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


def test_tc010_user_sees_answer_from_document_tagged_to_their_own_team(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales"])
    _upload_document(admin_client, "Q3 Sales Report.pdf", "Q3 revenue was $2.4M", ["Sales"])

    maria = _signed_in_as(client, maria_email, maria_pw)
    body = _ask(maria, "What was Q3 revenue?")

    assert "$2.4M" in body["answer"]
    assert any("Q3 Sales Report.pdf" in name for name in _cited_names(body)) or _mentions(
        body, "Q3 Sales Report.pdf"
    )


def test_tc012_document_tagged_to_several_teams_is_retrievable_via_any_one_of_them(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    liam_email, liam_pw = _new_member(db_session, "liam")
    liam_id = _admin_user_id(admin_client, liam_email)
    _set_teams(admin_client, liam_id, ["Sales", "Ops"])
    _upload_document(
        admin_client,
        "Ops Safety Guide.pdf",
        "Evacuation procedure is to use stairwell B",
        ["Ops", "Legal"],
    )

    liam = _signed_in_as(client, liam_email, liam_pw)
    body = _ask(liam, "What is the evacuation procedure?")

    assert "stairwell B" in body["answer"]
    assert any("Ops Safety Guide.pdf" in name for name in _cited_names(body)) or _mentions(
        body, "Ops Safety Guide.pdf"
    )


def test_tc013_document_tagged_to_a_team_the_user_is_not_in_is_never_used_or_cited(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales"])
    _upload_document(
        admin_client, "Finance Forecast.pdf", "Net margin forecast is 18%", ["Finance"]
    )

    maria = _signed_in_as(client, maria_email, maria_pw)
    body = _ask(maria, "What is the net margin forecast?")

    assert _looks_like_not_found(body), body
    assert "18%" not in body["answer"]
    assert not any("Finance Forecast.pdf" in name for name in _cited_names(body))
    assert "Finance Forecast.pdf" not in str(body)


def test_tc015_granting_a_team_membership_allows_retrieval_on_the_next_question_new_session(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales"])
    _upload_document(
        admin_client, "Finance Forecast.pdf", "Net margin forecast is 18%", ["Finance"]
    )

    _set_teams(admin_client, maria_id, ["Sales", "Finance"])

    maria = _signed_in_as(client, maria_email, maria_pw)
    body = _ask(maria, "What is the net margin forecast?")

    assert "18%" in body["answer"]
    assert any("Finance Forecast.pdf" in name for name in _cited_names(body)) or _mentions(
        body, "Finance Forecast.pdf"
    )


def test_tc017_removing_a_team_membership_blocks_retrieval_on_the_next_question_new_session(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales", "Finance"])
    _upload_document(
        admin_client, "Finance Forecast.pdf", "Net margin forecast is 18%", ["Finance"]
    )

    _set_teams(admin_client, maria_id, ["Sales"])

    maria = _signed_in_as(client, maria_email, maria_pw)
    body = _ask(maria, "What is the net margin forecast?")

    assert _looks_like_not_found(body), body
    assert "18%" not in body["answer"]
    assert not any("Finance Forecast.pdf" in name for name in _cited_names(body))
    assert "Finance Forecast.pdf" not in str(body)


def test_tc018_granting_a_team_takes_effect_on_an_already_active_session_without_relogin(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales"])
    _upload_document(
        admin_client, "Finance Forecast.pdf", "Net margin forecast is 18%", ["Finance"]
    )

    # Maria signs in once, before the membership change, and never signs in again.
    maria = _signed_in_as(client, maria_email, maria_pw)

    _set_teams(admin_client, maria_id, ["Sales", "Finance"])

    body = _ask(maria, "What is the net margin forecast?")

    assert "18%" in body["answer"]
    assert any("Finance Forecast.pdf" in name for name in _cited_names(body)) or _mentions(
        body, "Finance Forecast.pdf"
    )


def test_tc019_revoking_a_team_blocks_an_already_active_session_without_relogin(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    maria_email, maria_pw = _new_member(db_session, "maria")
    maria_id = _admin_user_id(admin_client, maria_email)
    _set_teams(admin_client, maria_id, ["Sales", "Finance"])
    _upload_document(
        admin_client, "Finance Forecast.pdf", "Net margin forecast is 18%", ["Finance"]
    )

    # Maria signs in once, before the membership change, and never signs in again.
    maria = _signed_in_as(client, maria_email, maria_pw)

    _set_teams(admin_client, maria_id, ["Sales"])

    body = _ask(maria, "What is the net margin forecast?")

    assert _looks_like_not_found(body), body
    assert "18%" not in body["answer"]
    assert not any("Finance Forecast.pdf" in name for name in _cited_names(body))
    assert "Finance Forecast.pdf" not in str(body)
