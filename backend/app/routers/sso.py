"""Entra ID OIDC sign-in: begin the flow and exchange its authorization code.

`app.auth` already owns POST /auth/login and GET /auth/me (and the `LoginResponse` both
sign-in routes share), so this router only adds the two SSO endpoints under the same
/auth prefix: GET /auth/sso/login redirects to Microsoft, POST /auth/sso/callback
exchanges the code Microsoft sends back, provisions/matches the user and signs them in.
"""

import secrets
from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.auth import LoginResponse, issue_token
from app.database import get_db
from app.errors import SSO_EXCHANGE_FAILED
from app.schemas import SsoCallbackRequest
from app.services import exchange_sso_code, provision_sso_user, sso_authorize_url, sso_claims_email

router = APIRouter(prefix="/auth/sso", tags=["Auth"])


@router.get("/login", status_code=status.HTTP_302_FOUND)
def sso_login() -> RedirectResponse:
    """Begin Entra ID OIDC sign-in by redirecting to the Microsoft authorize endpoint."""
    state = secrets.token_urlsafe(16)
    return RedirectResponse(sso_authorize_url(state), status_code=status.HTTP_302_FOUND)


@router.post("/callback", responses={400: SSO_EXCHANGE_FAILED.openapi()})
def sso_callback(
    body: SsoCallbackRequest, session: Annotated[Session, Depends(get_db)]
) -> LoginResponse:
    """Exchange the Entra authorization code, provision/match the user, and sign in.

    The organisation's identity provider is the source of truth for who the user is;
    this never asks for a password. A first-time SSO email is provisioned as a normal
    user with a password nobody knows (a random one, hashed like any other, AC-004), so
    the account exists for `GET /auth/me` and the rest of the API without ever accepting
    a plain-text password for it.
    """
    try:
        claims = exchange_sso_code(body.code)
    except ValueError:
        raise SSO_EXCHANGE_FAILED.as_exception() from None

    email = sso_claims_email(claims)
    if not email:
        raise SSO_EXCHANGE_FAILED.as_exception()

    user = provision_sso_user(session, email)
    return LoginResponse(token=issue_token(session, user))
