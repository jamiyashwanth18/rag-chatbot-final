"""Sign-out and the session-aware /auth/me (US-002: AC-005, AC-006, AC-007).

`app.auth` already owns POST /auth/login, GET /auth/sso/* and the dependencies every
route here relies on: `current_user` (the signed-in user, refusing a token whose
session was signed out, went idle past the inactivity lifetime, or whose owner was
deactivated) and `current_session` (the session row itself, for logout to revoke).
This router adds this story's two endpoints under the same /auth prefix: POST
/auth/logout revokes the caller's current session, and GET /auth/me reports the
user's profile and role/team membership once `current_user` has already proved the
session is still good.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_session, current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import User, UserSession
from app.schemas import LogoutResponse, MeResponse
from app.services import role_team_names

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/logout", responses={401: NOT_SIGNED_IN.openapi()})
def logout(
    record: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> LogoutResponse:
    """Revoke the caller's current session (AC-005): every later request with this
    same token, including a second sign-out, is then refused (`current_session`/
    `current_user` both check `revoked`).
    """
    record.revoked = True
    session.commit()
    return LogoutResponse(revoked=True)


@router.get("/me", responses={401: NOT_SIGNED_IN.openapi()})
def me(user: Annotated[User, Depends(current_user)]) -> MeResponse:
    """Reaching here at all already proves the session is still good: not signed out
    (AC-005), not idle past the inactivity lifetime (AC-006), and the user not since
    deactivated (AC-007). Report the profile and current role/team membership, read
    fresh so a membership change takes effect on the very next call (AC-010).
    """
    return MeResponse(
        id=user.id, email=user.email, role=user.role, role_teams=role_team_names(user)
    )
