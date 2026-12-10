"""Error codes: one named constant per failure an endpoint can return.

A route declares these in its `responses=` mapping, so the OpenAPI document (and the
client generated from it) describe them, and raises `SOME_ERROR.as_exception()` so the
actual HTTP response matches what was declared, word for word.
"""

from dataclasses import dataclass

from fastapi import HTTPException


@dataclass(frozen=True)
class ApiError:
    status_code: int
    detail: str

    def as_exception(self) -> HTTPException:
        return HTTPException(self.status_code, self.detail)

    def openapi(self) -> dict[str, object]:
        """What to put under this status code in a route's `responses=` mapping."""
        return {"description": self.detail}


# POST /auth/login
# A single, generic failure for both "no such email" and "wrong password", so the
# response never reveals whether the email belongs to a registered account (AC-002,
# NFR-002).
LOGIN_FAILED = ApiError(401, "Wrong email or password.")

# GET /auth/me and anything else behind Depends(current_user): no token, an expired
# one, or one for a user/session that no longer exists.
NOT_SIGNED_IN = ApiError(401, "Sign in first.")

# POST /auth/sso/callback: the authorization code Entra ID gave the frontend could not
# be exchanged for a token (invalid, expired or already used).
SSO_EXCHANGE_FAILED = ApiError(400, "Could not exchange the authorization code.")

# GET /admin/users and PATCH /admin/users/{id}: the signed-in user is authenticated but
# is not an administrator.
ADMIN_ACCESS_REQUIRED = ApiError(403, "Admin access required.")

# PATCH /admin/users/{id}: no user with this id exists.
USER_NOT_FOUND = ApiError(404, "No such user.")

# POST /documents: the uploaded file's type is not one this chatbot can ingest
# (AC-012). The message names every format accepted so the admin can act on it.
UNSUPPORTED_FILE_TYPE = ApiError(
    400, "Unsupported file type. Supported formats are PDF, Word (.doc/.docx) and plain text."
)

# PATCH /admin/documents/{id}: no document with this id exists.
DOCUMENT_NOT_FOUND = ApiError(404, "No such document.")

# PATCH /admin/documents/{id}: a given role/team tag does not name an existing
# role/team (AC-016). The document's tags are left unchanged.
INVALID_ROLE_TEAM = ApiError(400, "One or more role/team tags do not exist.")
