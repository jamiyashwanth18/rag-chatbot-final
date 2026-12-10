"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from datetime import datetime

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class SsoCallbackRequest(ApiModel):
    """Body of POST /auth/sso/callback: the Entra ID OIDC authorization code."""

    code: str
    state: str | None = None


class AdminUserRead(ApiModel):
    """One row of GET /admin/users, and what PATCH /admin/users/{id} returns.

    `role_teams` is the user's current role/team membership (role_teams.name), as it
    stands right after the request: retrieval for this user's next question is
    restricted to documents tagged to these names (AC-008, AC-010).
    """

    id: str
    email: str
    role_teams: list[str]
    active: bool


class AdminUserListResponse(ApiModel):
    users: list[AdminUserRead]


class AdminUserUpdateRequest(ApiModel):
    """Body of PATCH /admin/users/{id}.

    Both fields are optional so an admin can change just one of them; omitting a field
    leaves it as it is. Setting `active` to false deactivates the user, which revokes
    their active sessions.
    """

    role_teams: list[str] | None = None
    active: bool | None = None


class MeResponse(ApiModel):
    """What GET /auth/me returns: the signed-in user's profile and current role/team
    membership (role_teams.name), read fresh so a membership change takes effect on the
    very next call (AC-010). Reaching this endpoint at all already proves the session is
    still valid: not signed out (AC-005), not expired from inactivity (AC-006), and the
    owning user not since deactivated (AC-007).
    """

    id: str
    email: str
    role: str
    role_teams: list[str]


class LogoutResponse(ApiModel):
    """What POST /auth/logout returns: confirmation that the current session was
    revoked server-side, so the same token is rejected by every later request (AC-005).
    """

    revoked: bool = True


class DocumentRead(ApiModel):
    """One document: what POST /documents returns right after upload, and one row of
    GET /admin/documents (AC-011, AC-013).

    `status` is the document's current processing status: "queued", "processing",
    "ready" or "failed" (AC-020). Upload enqueues ingestion in the background
    (NFR-008) rather than waiting for it, so the upload response always reports
    "queued"; it moves on from there as app.ingestion works through it, and a
    "failed" document can be retried (POST /admin/documents/{id}/retry, AC-021).
    `role_teams` are the tags (role_teams.name) that restrict which users can retrieve
    this document (US-003).
    """

    id: str
    name: str
    uploaded_at: datetime
    status: str
    role_teams: list[str]


class DocumentListResponse(ApiModel):
    """What GET /admin/documents returns: every document, for the document management
    screen (AC-013).
    """

    documents: list[DocumentRead]


class DocumentUpdateRequest(ApiModel):
    """Body of PATCH /admin/documents/{id}.

    `role_teams` is the full, replacement set of role/team tags (role_teams.name) for
    this document: omitting the field leaves the current tags as they are, while
    supplying a list (including an empty one) replaces them outright. A name that is
    not an existing role/team is rejected and the document's tags are left unchanged
    (AC-014, AC-016). `name` lets an admin correct the document's display name; omitting
    it leaves it as it is.
    """

    name: str | None = None
    role_teams: list[str] | None = None


class DocumentDeleteResponse(ApiModel):
    """What DELETE /admin/documents/{id} returns: confirmation that the document and its
    indexed chunks were removed, so its content is no longer eligible for retrieval
    (AC-017).
    """

    deleted: bool = True
