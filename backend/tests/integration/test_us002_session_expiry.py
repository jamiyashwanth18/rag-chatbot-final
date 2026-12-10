"""Session expiry and sign-out: US-002 integration tests, one per reviewed test case.

Covers /auth/logout ending a session (AC-005), inactivity-based expiry (AC-006), and the
loss of access a user suffers once an administrator deactivates their account (AC-007).
"""

import secrets
import time
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email(prefix: str) -> str:
    """A fresh address per test: the database may already hold users the app seeded."""
    return f"{prefix}-{uuid4().hex[:12]}@example.com"


def _login(client: TestClient, db_session: Session, prefix: str) -> tuple[str, str]:
    """Create a normal user and sign them in. Returns (email, token)."""
    email = _email(prefix)
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200, login_response.text
    token = login_response.json()["token"]
    assert token
    return email, token


def test_tc001_sign_out_revokes_the_session(client: TestClient, db_session: Session) -> None:
    _, token = _login(client, db_session, "alice")
    client.headers["Authorization"] = f"Bearer {token}"

    logout_response = client.post("/auth/logout")
    assert logout_response.status_code == 200, logout_response.text

    me_response = client.get("/auth/me")
    assert me_response.status_code == 401


def test_tc003_signing_out_an_already_revoked_session_fails(
    client: TestClient, db_session: Session
) -> None:
    _, token = _login(client, db_session, "alice")
    client.headers["Authorization"] = f"Bearer {token}"

    first_logout = client.post("/auth/logout")
    assert first_logout.status_code == 200, first_logout.text

    second_logout = client.post("/auth/logout")
    assert second_logout.status_code == 401


def test_tc004_session_expires_after_exceeding_the_inactivity_limit(
    client: TestClient, db_session: Session
) -> None:
    _, token = _login(client, db_session, "bob")
    client.headers["Authorization"] = f"Bearer {token}"

    # The configured session inactivity lifetime is 15 minutes (precondition): wait past
    # it, as the case directs, then prove the session is no longer honoured.
    time.sleep(16 * 60)

    me_response = client.get("/auth/me")
    assert me_response.status_code == 401


def test_tc006_session_remains_valid_within_the_inactivity_limit(
    client: TestClient, db_session: Session
) -> None:
    _, token = _login(client, db_session, "bob")
    client.headers["Authorization"] = f"Bearer {token}"

    # Well inside the 15-minute inactivity limit: the session must still be honoured.
    time.sleep(10 * 60)

    me_response = client.get("/auth/me")
    assert me_response.status_code == 200


def test_tc007_deactivating_a_user_ends_their_existing_session(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    _, carol_token = _login(client, db_session, "carol")
    carol = TestClient(client.app)
    carol.headers["Authorization"] = f"Bearer {carol_token}"
    carol_id = carol.get("/auth/me").json()["id"]

    # admin_client is already signed in as an administrator (the fixture logs in the
    # same way the case's second step does).
    patch_response = admin_client.patch(f"/admin/users/{carol_id}", json={"active": False})
    assert patch_response.status_code == 200, patch_response.text
    assert patch_response.json()["active"] is False

    chat_response = carol.post("/chat", json={"question": "What is the leave policy?"})
    assert chat_response.status_code == 401


def test_tc009_deactivated_user_cannot_start_a_new_session(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    email = _email("dave")
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200, login_response.text
    dave = TestClient(client.app)
    dave.headers["Authorization"] = f"Bearer {login_response.json()['token']}"
    dave_id = dave.get("/auth/me").json()["id"]

    patch_response = admin_client.patch(f"/admin/users/{dave_id}", json={"active": False})
    assert patch_response.status_code == 200, patch_response.text
    assert patch_response.json()["active"] is False

    relogin_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert relogin_response.status_code == 401
    assert "token" not in relogin_response.json()
