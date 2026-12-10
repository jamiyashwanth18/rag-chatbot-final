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
from collections.abc import Iterable
from datetime import UTC, datetime
from typing import Any
from urllib.parse import urlencode
from uuid import uuid4

import httpx
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import DOCUMENT_NOT_FOUND, INVALID_ROLE_TEAM, UNSUPPORTED_FILE_TYPE
from app.ingestion import enqueue as enqueue_document_ingestion
from app.ingestion import retry as retry_document_ingestion
from app.models import Document, DocumentRoleTeam, RoleTeam, User, UserRoleTeam
from app.storage import is_supported_file, store_document

DOCUMENT_STATUS_QUEUED = "queued"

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


# --- Role/team membership (US-003: AC-008, AC-009, AC-010, NFR-004) --------------


def role_team_names(user: User) -> list[str]:
    """The names of the role/teams `user` currently belongs to, sorted for a stable read."""
    return sorted(membership.role_team.name for membership in user.memberships)


def set_role_team_memberships(session: Session, user: User, names: Iterable[str]) -> None:
    """Make `user`'s membership exactly these names: the admin set, no more, no less.

    A name with no matching role_teams row yet is created (an admin may grant a team
    before any document is tagged to it); a name dropped from the given list removes
    that membership so the next question this user asks no longer sees it (AC-010).
    """
    wanted = {name.strip() for name in names if name.strip()}
    current = {membership.role_team.name: membership for membership in user.memberships}
    for name, membership in current.items():
        if name not in wanted:
            session.delete(membership)
    for name in wanted:
        if name in current:
            continue
        role_team = session.scalars(select(RoleTeam).where(RoleTeam.name == name)).first()
        if role_team is None:
            role_team = RoleTeam(id=str(uuid4()), name=name)
            session.add(role_team)
            session.flush()
        session.add(UserRoleTeam(user_id=user.id, role_team_id=role_team.id))
    session.flush()


def user_role_team_names(session: Session, user_id: str) -> set[str]:
    """The role/team names `user_id` belongs to right now, read fresh from the database.

    Never cached on the request or the session: a question asked right after an admin
    changes this user's membership (same process, no new login, TC-018/TC-019) must see
    the change, so this always re-queries rather than trusting a loaded relationship.
    """
    rows = session.execute(
        select(RoleTeam.name)
        .join(UserRoleTeam, UserRoleTeam.role_team_id == RoleTeam.id)
        .where(UserRoleTeam.user_id == user_id)
    ).scalars()
    return set(rows)


def is_document_eligible(
    document_role_teams: Iterable[str], user_role_teams: Iterable[str]
) -> bool:
    """Whether a document tagged to `document_role_teams` may be retrieved for this user.

    Eligible the moment the document shares at least one role/team with the user
    (AC-008, TC-012): membership in every tag is never required. A document with no
    role/team tag at all is never eligible; tagging is how a document becomes visible.
    """
    return bool(set(document_role_teams) & set(user_role_teams))


def filter_eligible_documents(
    documents: Iterable[Any],
    user_role_teams: Iterable[str],
    *,
    role_teams: Any = lambda d: d.role_teams,
) -> list[Any]:
    """`documents` restricted to the ones `is_document_eligible` allows for this user.

    The retrieval and citation steps of answering a question (AC-008, AC-009) should
    call this (or `is_document_eligible` directly) before a document's content, or its
    name, can reach the answer or its sources.
    """
    wanted = set(user_role_teams)
    return [
        document for document in documents if is_document_eligible(role_teams(document), wanted)
    ]


# --- Document upload and listing (US-004: AC-011, AC-012, AC-013) ----------------


def document_role_team_names(document: Document) -> list[str]:
    """The names of the role/teams `document` is tagged to, sorted for a stable read."""
    return sorted(tag.role_team.name for tag in document.tags)


def _tag_document(session: Session, document: Document, names: Iterable[str]) -> None:
    for name in sorted({name.strip() for name in names if name.strip()}):
        role_team = session.scalars(select(RoleTeam).where(RoleTeam.name == name)).first()
        if role_team is None:
            role_team = RoleTeam(id=str(uuid4()), name=name)
            session.add(role_team)
            session.flush()
        session.add(DocumentRoleTeam(document_id=document.id, role_team_id=role_team.id))
    session.flush()


def set_document_role_teams(session: Session, document: Document, names: Iterable[str]) -> None:
    """Makes `document`'s tags exactly these role/team names (US-005: AC-014, AC-016).

    Unlike a user's membership (`set_role_team_memberships`), a name that names no
    existing role/team is never auto-created here: it raises `INVALID_ROLE_TEAM` and
    leaves `document`'s tags exactly as they were, so a typo in an admin's update can
    never silently create a tag nobody can ever grant a user (AC-016). An empty list is
    a valid update: it untags the document outright, which makes it unretrievable by any
    non-admin user from the next query on (AC-015).
    """
    wanted = {name.strip() for name in names if name.strip()}
    found = {
        role_team.name: role_team
        for role_team in session.scalars(select(RoleTeam).where(RoleTeam.name.in_(wanted))).all()
    }
    missing = wanted - set(found)
    if missing:
        raise INVALID_ROLE_TEAM.as_exception()
    current_names = {tag.role_team.name for tag in document.tags}
    for tag in list(document.tags):
        if tag.role_team.name not in wanted:
            session.delete(tag)
    for name in wanted - current_names:
        session.add(DocumentRoleTeam(document_id=document.id, role_team_id=found[name].id))
    session.flush()


def enqueue_ingestion(document_id: str) -> None:
    """Queues `document_id` for background chunking and indexing, so POST /documents
    can return before that work runs (NFR-008, AC-019). Delegates to app.ingestion,
    which places it on the Redis queue and starts processing it in the background
    (app.ingestion.enqueue); never raises, so an unreachable queue never fails the
    upload itself.
    """
    enqueue_document_ingestion(document_id)


def remove_document(session: Session, document_id: str) -> None:
    """Deletes the document named `document_id` and its tags (AC-017).

    Once this commits, `document_id` no longer appears in GET /admin/documents and its
    content can never again be retrieved or cited: its role/team tags cascade-delete
    with it (`Document.tags`, delete-orphan), and its chunks (document_chunks, US-008)
    cascade the same way once ingestion has created them. Raises `DOCUMENT_NOT_FOUND`
    when `document_id` names no document, changing nothing.
    """
    document = session.get(Document, document_id)
    if document is None:
        raise DOCUMENT_NOT_FOUND.as_exception()
    session.delete(document)
    session.commit()


def retry_ingestion(session: Session, document_id: str) -> Document:
    """Re-enqueues the document named `document_id` for ingestion (AC-021).

    Raises `DOCUMENT_NOT_FOUND` when no such document exists; retrying never requires
    the document to currently be "failed", so an admin can also use it to nudge a
    document that is taking unusually long.
    """
    document = session.get(Document, document_id)
    if document is None:
        raise DOCUMENT_NOT_FOUND.as_exception()
    retry_document_ingestion(session, document)
    session.refresh(document)
    return document


def create_document(
    session: Session, *, name: str, content: bytes, role_teams: Iterable[str]
) -> Document:
    """Validates, stores (encrypted, separate from the database, NFR-007) and queues
    `content` named `name` for ingestion (AC-011). Raises `UNSUPPORTED_FILE_TYPE` (as an
    `HTTPException`) when `name`'s extension is not one this chatbot ingests (AC-012).
    """
    if not is_supported_file(name):
        raise UNSUPPORTED_FILE_TYPE.as_exception()
    document = Document(
        id=str(uuid4()),
        name=name,
        uploaded_at=datetime.now(UTC),
        status=DOCUMENT_STATUS_QUEUED,
    )
    session.add(document)
    session.flush()
    _tag_document(session, document, role_teams)
    store_document(document.id, content)
    session.commit()
    session.refresh(document)
    enqueue_ingestion(document.id)
    return document
