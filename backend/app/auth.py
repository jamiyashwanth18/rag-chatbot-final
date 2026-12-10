"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.database import get_db
from app.models import User, UserSession

ADMIN_ROLE = "admin"
USER_ROLE = "user"
TOKEN_LIFETIME = timedelta(hours=12)

# How long a session may sit idle before it is treated as expired (AC-006, NFR-003).
# SESSION_INACTIVITY_MINUTES lets a deployment tune this; local runs and tests default
# to 15 minutes.
SESSION_INACTIVITY_LIFETIME = timedelta(
    minutes=int(os.getenv("SESSION_INACTIVITY_MINUTES", "15") or "15")
)

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(ApiModel):
    email: str
    password: str


class LoginResponse(ApiModel):
    # "token", not "access_token": one word reads the same in camelCase, and it is a name
    # the platform's smoke check looks for.
    token: str


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


def find_user(session: Session, email: str) -> User | None:
    return session.scalars(select(User).where(User.email == email)).first()


def ensure_user(session: Session, *, email: str, password: str, role: str) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    session.add(User(**values))
    session.flush()
    return True


def issue_token(session: Session, user: User) -> str:
    """A bearer token for `user`, backing it with a new, live row in `sessions`.

    The row's id is the token's `jti` claim: `current_user`/`current_session` look it
    up on every request, so sign-out (AC-005) and inactivity (AC-006) can invalidate the
    token server-side, something the JWT's own signature can never be made to forget.
    """
    now = datetime.now(UTC)
    jti = str(uuid4())
    session.add(
        UserSession(
            id=jti,
            user_id=str(getattr(user, _KEY)),
            created_at=now,
            last_seen_at=now,
            revoked=False,
        )
    )
    session.commit()
    claims = {
        "sub": str(getattr(user, _KEY)),
        "jti": jti,
        "role": user.role,
        "iat": now,
        "exp": now + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Sign in first.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def _decode_jti(token: str) -> str:
    try:
        claims = jwt.decode(token, _SECRET, algorithms=[_ALGORITHM])
        return str(claims["jti"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise _refused() from None


def _active_session(session: Session, jti: str) -> UserSession:
    """The live `sessions` row for `jti`: not revoked, not idle past the inactivity
    lifetime. Touches `last_seen_at` so the clock resets on every request that reaches
    here (AC-006); a session found idle too long is marked revoked on the way out, so
    sign-out and expiry leave the same, single tell: `revoked`.
    """
    record = session.get(UserSession, jti)
    if record is None or record.revoked:
        raise _refused()
    now = datetime.now(UTC)
    last_seen = record.last_seen_at
    if last_seen.tzinfo is None:
        last_seen = last_seen.replace(tzinfo=UTC)
    if now - last_seen > SESSION_INACTIVITY_LIFETIME:
        record.revoked = True
        session.commit()
        raise _refused()
    record.last_seen_at = now
    session.commit()
    return record


def current_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> UserSession:
    """The signed-in session row. `Depends` this when a route (e.g. logout) must act on
    the session itself, not just the user it belongs to.
    """
    if credentials is None:
        raise _refused()
    jti = _decode_jti(credentials.credentials)
    return _active_session(session, jti)


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. Add `Depends(current_user)` to any route that needs one.

    Refuses a token with no live session row behind it: already signed out (AC-005),
    idle past the inactivity lifetime (AC-006), or whose owning user is no longer
    active (AC-007, checked here even when the session row itself is still fresh).
    """
    if credentials is None:
        raise _refused()
    jti = _decode_jti(credentials.credentials)
    record = _active_session(session, jti)
    user = session.get(User, record.user_id)
    if user is None or not user.active:
        raise _refused()
    return user


@router.post("/login")
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    user = find_user(session, body.email.strip())
    password_ok = user is not None and verify_password(body.password, user.password_hash or "")
    if user is None or not user.active or not password_ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password.")
    return LoginResponse(token=issue_token(session, user))


@router.get("/me")
def me(user: Annotated[User, Depends(current_user)]) -> CurrentUser:
    return CurrentUser(id=str(getattr(user, _KEY)), email=user.email, role=user.role)
