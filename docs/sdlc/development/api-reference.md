# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| GET | /admin/users | list_users | `backend/app/routers/admin_users.py:41` | — |
| PATCH | /admin/users/{id} | update_user | `backend/app/routers/admin_users.py:50` | — |
| POST | /auth/login | login | `backend/app/auth.py:200` | — |
| POST | /auth/logout | logout | `backend/app/routers/auth.py:28` | — |
| GET | /auth/me | me | `backend/app/auth.py:209` | — |
| GET | /auth/me | me | `backend/app/routers/auth.py:42` | Reaching here at all already proves the session is still good: not signed out |
| POST | /auth/sso/callback | sso_callback | `backend/app/routers/sso.py:32` | — |
| GET | /auth/sso/login | sso_login | `backend/app/routers/sso.py:25` | Begin Entra ID OIDC sign-in by redirecting to the Microsoft authorize endpoint. |
| GET | /health | health | `backend/app/main.py:93` | Liveness probe, and the only route here that is not a stub. |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /admin/documents/{id}
- GET /admin/audit-logs
- GET /admin/documents
- GET /conversations
- GET /conversations/{id}
- GET /documents
- PATCH /admin/documents/{id}
- POST /admin/documents/{id}/retry
- POST /chat
- POST /documents
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `422b398`
<!-- sdlc:auto:end source -->
