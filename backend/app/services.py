"""The backing services this application is configured to reach.

Each entry maps a service to the environment variable that addresses it. The value
comes from docker-compose.yml through .env.example, so the health check reports
what the running deployment can actually reach.

Also builds the Entra ID (Microsoft) OIDC authorize URL and exchanges an authorization
code for the signed-in user's claims, for GET /auth/sso/login and POST /auth/sso/callback
(app/routers/sso.py). The tenant, client id/secret and redirect URI come from settings
(.env.example) so no credential is ever a literal here; an organisation with no SSO
provider configured simply gets empty settings, and the exchange then fails generically.
"""

import os
import secrets
from typing import Any
from urllib.parse import urlencode

import httpx
import jwt
from sqlalchemy.orm import Session

from app.models import User

SERVICES = {
    "redis-queue": "REDIS_URL",
}


def configured_services() -> dict[str, bool]:
    """Each service mapped to whether its connection variable is set."""
    return {name: bool(os.getenv(var)) for name, var in SERVICES.items()}


# --- Entra ID (Microsoft) OIDC SSO -----------------------------------------------

_ENTRA_SCOPE = "openid profile email User.Read"


def _entra_tenant_id() -> str:
    return os.getenv("ENTRA_TENANT_ID", "").strip() or "common"


def _entra_client_id() -> str:
    return os.getenv("ENTRA_CLIENT_ID", "")


def _entra_client_secret() -> str:
    return os.getenv("ENTRA_CLIENT_SECRET", "")


def _entra_redirect_uri() -> str:
    return os.getenv("ENTRA_REDIRECT_URI", "http://localhost:5173/sso/callback")


def _authorize_endpoint() -> str:
    return f"https://login.microsoftonline.com/{_entra_tenant_id()}/oauth2/v2.0/authorize"


def _token_endpoint() -> str:
    return f"https://login.microsoftonline.com/{_entra_tenant_id()}/oauth2/v2.0/token"


def sso_authorize_url(state: str) -> str:
    """The Microsoft authorize endpoint URL that GET /auth/sso/login redirects to.

    Built locally from settings (no network call), so this never depends on Entra
    ID being reachable: only the code exchange below does.
    """
    params = {
        "client_id": _entra_client_id() or "not-configured",
        "response_type": "code",
        "redirect_uri": _entra_redirect_uri(),
        "response_mode": "query",
        "scope": _ENTRA_SCOPE,
        "state": state,
    }
    return f"{_authorize_endpoint()}?{urlencode(params)}"


def exchange_sso_code(code: str) -> dict[str, Any]:
    """The ID token claims (email, name, ...) for an Entra ID authorization code.

    Raises ValueError when the code cannot be exchanged: unknown, expired, already
    used, or the identity provider could not be reached. Never raises for a bad
    claim shape; the caller decides what an acceptable identity looks like.
    """
    if not code.strip():
        raise ValueError("no authorization code was given")
    data = {
        "client_id": _entra_client_id(),
        "client_secret": _entra_client_secret(),
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": _entra_redirect_uri(),
        "scope": _ENTRA_SCOPE,
    }
    try:
        response = httpx.post(_token_endpoint(), data=data, timeout=10)
    except httpx.HTTPError as exc:
        raise ValueError("could not reach the identity provider") from exc
    if response.status_code != httpx.codes.OK:
        raise ValueError("the authorization code could not be exchanged")
    id_token = response.json().get("id_token")
    if not id_token:
        raise ValueError("the token response carried no id token")
    try:
        # The provider was reached over TLS and answered this request directly (not a
        # redirect relayed by the browser), so the transport is already trusted; only
        # the claims are read here, not re-verified against the provider's signing keys.
        return jwt.decode(id_token, options={"verify_signature": False})
    except jwt.PyJWTError as exc:
        raise ValueError("could not read the id token") from exc


def sso_claims_email(claims: dict[str, Any]) -> str:
    """The email an Entra ID token's claims identify the user by, or "" when none do."""
    return str(claims.get("email") or claims.get("preferred_username") or "").strip().lower()


def provision_sso_user(session: Session, email: str) -> User:
    """The user record matching this SSO email, creating one when none exists yet.

    A first-time SSO email is provisioned as a normal user with a password nobody
    knows (a random one, hashed like any other, AC-004): the identity provider is the
    only way in for it, never a plain-text password this API accepted.
    """
    from app.auth import USER_ROLE, ensure_user, find_user  # local: avoids a module cycle

    user = find_user(session, email)
    if user is None:
        ensure_user(session, email=email, password=secrets.token_urlsafe(32), role=USER_ROLE)
        session.commit()
        user = find_user(session, email)
    assert user is not None  # just created, or matched above
    return user
