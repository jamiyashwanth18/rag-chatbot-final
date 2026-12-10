# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign in to the chatbot | US-001, US-001-T1, US-001-T2, US-001-T3, US-001-T4 | 1 | GET /auth/me, GET /auth/sso/login, POST /auth/login, POST /auth/sso/callback, api, database, entra, frontend, sessions, users | .env.example, README.md, backend/app/errors.py, backend/app/main.py, backend/app/routers/sso.py +33 more | d79d51f | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | — |
| US-002 | EPIC-001 | Session expiry and sign-out | US-002 | 1 | GET /auth/me, POST /auth/logout, api, database, sessions, users | .env.example, README.md, backend/alembic/versions/0003_sessions.py, backend/app/auth.py, backend/app/main.py +13 more | 1bcd26a | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-003 | EPIC-001 | Role/team membership governs document access | US-003, US-003-T1, US-003-T2, US-003-T3 | 1 | GET /admin/users, PATCH /admin/users/{id}, api, database, role_teams, user_role_teams, users | backend/alembic/versions/0002_role_team_membership.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +10 more | e5b70a1 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-004 | EPIC-002 | Upload documents | US-004, US-004-T1, US-004-T2, US-004-T3, US-004-T4 | 2 | GET /admin/documents, POST /documents, api, database, documents, frontend, object_store, queue | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-005 | EPIC-002 | Tag documents to roles/teams | US-005 | 2 | PATCH /admin/documents/{id}, api, database, document_role_teams, documents, frontend, role_teams | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-006 | EPIC-002 | Manage and remove documents | US-006 | 2 | DELETE /admin/documents/{id}, PATCH /admin/documents/{id}, api, database, document_chunks, documents, object_store | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-003 | Background ingestion of uploaded documents | US-007, US-007-T1, US-007-T2, US-007-T3 | 2 | GET /admin/documents, POST /admin/documents/{id}/retry, api, database, documents, queue, worker | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-008 | EPIC-003 | Chunking and embeddings-based indexing | US-008, US-008-T1, US-008-T2, US-008-T3 | 3 | database, document_chunks, documents, openai, worker | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-004 | Ask a natural-language question | US-009, US-009-T1, US-009-T2, US-009-T3 | 3 | POST /chat, api, conversations, database, document_chunks, document_role_teams, documents, frontend, messages, openai | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-004 | Answers grounded strictly in retrieved documents | US-010 | 3 | POST /chat, api, document_chunks, messages, openai | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-004 | Source citations on each answer | US-011 | 3 | POST /chat, api, database, frontend, message_citations, messages | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-005 | Browse available documents | US-012 | 4 | GET /documents, api, database, document_role_teams, documents, frontend | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-013 | EPIC-006 | View conversation history | US-013 | 4 | GET /conversations, GET /conversations/{id}, api, conversations, database, frontend, message_citations, messages | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-007 | Audit-log query and answer activity | US-014 | 5 | GET /admin/audit-logs, api, audit_logs, database | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
<!-- sdlc:auto:end matrix -->
