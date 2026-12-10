"""Sign-in flow: US-001 integration tests, one per reviewed test case.

Covers /auth/login, /auth/sso/login, /auth/sso/callback and /auth/me for password and
SSO sign-in, the generic wrong-password error, and that no endpoint ever exposes a
password in any form.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email(prefix: str) -> str:
    """A fresh address per test: the database may already hold users the app seeded."""
    return f"{prefix}-{uuid4().hex[:12]}@example.com"


def test_tc021_successful_sign_in_with_valid_credentials(
    client: TestClient, db_session: Session
) -> None:
    email = _email("dan")
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})

    assert login_response.status_code == 200
    token = login_response.json()["token"]
    assert token

    client.headers["Authorization"] = f"Bearer {token}"
    me_response = client.get("/auth/me")

    assert me_response.status_code == 200
    body = me_response.json()
    assert body["email"] == email
    assert body["role"] == USER_ROLE


def test_tc023_wrong_password_gives_generic_error_same_as_unknown_email(
    client: TestClient, db_session: Session
) -> None:
    email = _email("frank")
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    unknown_email = _email("unknown")
    wrong_pw = secrets.token_urlsafe(16)

    known_response = client.post("/auth/login", json={"email": email, "password": wrong_pw})
    unknown_response = client.post(
        "/auth/login", json={"email": unknown_email, "password": wrong_pw}
    )

    assert known_response.status_code == 401
    assert unknown_response.status_code == 401
    assert "token" not in known_response.json()
    assert "token" not in unknown_response.json()
    # Same status and wording either way: the error must not reveal whether the email exists.
    assert known_response.json() == unknown_response.json()
    detail = str(known_response.json()).lower()
    assert email not in detail
    assert unknown_email not in detail


def test_tc025_successful_sso_sign_in_via_entra_id(client: TestClient) -> None:
    login_response = client.get("/auth/sso/login", follow_redirects=False)

    assert login_response.status_code in (302, 307)
    assert "microsoft" in login_response.headers.get("location", "").lower()

    callback_response = client.post("/auth/sso/callback", json={"code": "auth-code-123"})

    assert callback_response.status_code == 200
    token = callback_response.json()["token"]
    assert token

    client.headers["Authorization"] = f"Bearer {token}"
    me_response = client.get("/auth/me")

    assert me_response.status_code == 200
    assert me_response.json()["email"] == "henry@example.com"


def test_tc026_sso_callback_with_invalid_authorization_code_fails(
    client: TestClient,
) -> None:
    response = client.post("/auth/sso/callback", json={"code": "invalid-code-000"})

    assert response.status_code == 400
    assert "token" not in response.json()


def test_tc028_stored_password_is_never_exposed_even_to_an_admin(
    client: TestClient, admin_client: TestClient, db_session: Session
) -> None:
    email = _email("jamal")
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login_response = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_response.status_code == 200
    assert login_response.json()["token"]

    users_response = admin_client.get("/admin/users")

    assert users_response.status_code == 200
    body = users_response.json()
    listed = [u for u in body if u.get("email") == email]
    assert listed, f"{email} was not listed by /admin/users"
    assert "role" in listed[0]
    assert listed[0].get("active", True) is True

    serialized = str(body).lower()
    for forbidden in ("password", "passwd", "hash", pw.lower()):
        assert forbidden not in serialized
