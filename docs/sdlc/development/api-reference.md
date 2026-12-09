# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:130` | — |
| GET | /auth/me | me | `backend/app/auth.py:138` | — |
| GET | /health | health | `backend/app/main.py:88` | Liveness probe, and the only route here that is not a stub. |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /admin/documents/{id}
- GET /admin/audit-logs
- GET /admin/documents
- GET /admin/users
- GET /auth/sso/login
- GET /conversations
- GET /conversations/{id}
- GET /documents
- PATCH /admin/documents/{id}
- PATCH /admin/users/{id}
- POST /admin/documents/{id}/retry
- POST /auth/logout
- POST /auth/sso/callback
- POST /chat
- POST /documents
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `49453e6`
<!-- sdlc:auto:end source -->
