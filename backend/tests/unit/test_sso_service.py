"""Unit tests for the Entra ID SSO logic in app/services.py (AC-003).

No network, no database: `sso_authorize_url` is pure string-building and
`exchange_sso_code` is tested with `httpx.post` monkeypatched, the way the identity
provider's token endpoint would answer.
"""

from typing import Any
from urllib.parse import parse_qs, urlparse

import httpx
import jwt
import pytest

from app import services


def test_ac003_authorize_url_points_at_the_microsoft_authorize_endpoint(monkeypatch) -> None:
    monkeypatch.setenv("ENTRA_TENANT_ID", "contoso-tenant")
    monkeypatch.setenv("ENTRA_CLIENT_ID", "contoso-client")
    monkeypatch.setenv("ENTRA_REDIRECT_URI", "https://app.example.com/sso/callback")

    url = services.sso_authorize_url("the-state-value")
    parsed = urlparse(url)
    query = parse_qs(parsed.query)

    assert parsed.scheme == "https"
    assert parsed.netloc == "login.microsoftonline.com"
    assert parsed.path == "/contoso-tenant/oauth2/v2.0/authorize"
    assert query["client_id"] == ["contoso-client"]
    assert query["redirect_uri"] == ["https://app.example.com/sso/callback"]
    assert query["state"] == ["the-state-value"]
    assert query["response_type"] == ["code"]


def test_ac003_authorize_url_falls_back_to_the_common_tenant(monkeypatch) -> None:
    monkeypatch.delenv("ENTRA_TENANT_ID", raising=False)

    url = services.sso_authorize_url("state")

    assert urlparse(url).path == "/common/oauth2/v2.0/authorize"


class _FakeResponse:
    def __init__(self, status_code: int, payload: dict[str, Any]) -> None:
        self.status_code = status_code
        self._payload = payload

    def json(self) -> dict[str, Any]:
        return self._payload


def test_ac003_exchange_reads_the_email_claim_from_a_good_token_response(monkeypatch) -> None:
    id_token = jwt.encode({"email": "henry@example.com"}, "unused", algorithm="HS256")

    def fake_post(url: str, data: dict[str, Any], timeout: int) -> _FakeResponse:
        assert data["code"] == "auth-code-123"
        return _FakeResponse(200, {"id_token": id_token})

    monkeypatch.setattr(services.httpx, "post", fake_post)

    claims = services.exchange_sso_code("auth-code-123")

    assert services.sso_claims_email(claims) == "henry@example.com"


def test_ac003_exchange_rejects_a_bad_authorization_code(monkeypatch) -> None:
    def fake_post(url: str, data: dict[str, Any], timeout: int) -> _FakeResponse:
        return _FakeResponse(400, {"error": "invalid_grant"})

    monkeypatch.setattr(services.httpx, "post", fake_post)

    with pytest.raises(ValueError):
        services.exchange_sso_code("invalid-code-000")


def test_ac003_exchange_rejects_when_the_provider_is_unreachable(monkeypatch) -> None:
    def fake_post(url: str, data: dict[str, Any], timeout: int) -> _FakeResponse:
        raise httpx.ConnectError("no route to host")

    monkeypatch.setattr(services.httpx, "post", fake_post)

    with pytest.raises(ValueError):
        services.exchange_sso_code("some-code")


def test_ac003_exchange_rejects_an_empty_code() -> None:
    with pytest.raises(ValueError):
        services.exchange_sso_code("")


def test_ac003_claims_email_falls_back_to_preferred_username() -> None:
    assert services.sso_claims_email({"preferred_username": "Henry@Example.com"}) == (
        "henry@example.com"
    )
    assert services.sso_claims_email({}) == ""
