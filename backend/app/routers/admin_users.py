"""Admin management of a user's role/team membership and active status.

GET /admin/users lists every user with their current role/team membership and active
status; PATCH /admin/users/{id} changes either (or both). Deactivating a user (`active:
false`) revokes their active sessions, and any membership change here takes effect on
that user's next question (AC-010, NFR-004). Both endpoints are admin-only.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, current_user
from app.database import get_db
from app.errors import ADMIN_ACCESS_REQUIRED, USER_NOT_FOUND
from app.models import User
from app.schemas import AdminUserListResponse, AdminUserRead, AdminUserUpdateRequest
from app.services import role_team_names, set_role_team_memberships

router = APIRouter(prefix="/admin/users", tags=["Admin Users"])


def admin_user(user: Annotated[User, Depends(current_user)]) -> User:
    """The signed-in user, when they are an administrator."""
    if user.role != ADMIN_ROLE:
        raise ADMIN_ACCESS_REQUIRED.as_exception()
    return user


def _read(user: User) -> AdminUserRead:
    return AdminUserRead(
        id=user.id,
        email=user.email,
        role_teams=role_team_names(user),
        active=user.active,
    )


@router.get("", responses={403: ADMIN_ACCESS_REQUIRED.openapi()})
def list_users(
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> AdminUserListResponse:
    users = session.scalars(select(User).order_by(User.email)).all()
    return AdminUserListResponse(users=[_read(user) for user in users])


@router.patch(
    "/{id}",
    responses={
        403: ADMIN_ACCESS_REQUIRED.openapi(),
        404: USER_NOT_FOUND.openapi(),
    },
)
def update_user(
    id: str,
    body: AdminUserUpdateRequest,
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> AdminUserRead:
    user = session.get(User, id)
    if user is None:
        raise USER_NOT_FOUND.as_exception()
    if body.role_teams is not None:
        set_role_team_memberships(session, user, body.role_teams)
    if body.active is not None:
        user.active = body.active
    session.commit()
    session.refresh(user)
    return _read(user)
