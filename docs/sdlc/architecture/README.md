# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture

Overview of the approved v1 architecture: an internal RAG chatbot letting energy & utilities staff and field workers get citation-backed, conversational answers grounded strictly in uploaded documents they're permitted to see, with role/team-scoped retrieval and full audit logging.

System: React 19 mobile-responsive SPA + FastAPI 0.115 backend + PostgreSQL 16/pgvector (users, roles/teams, document metadata, chunk embeddings, audit log) + Redis-backed ingestion worker + S3 encrypted original-file storage + OpenAI for embeddings and generation. Auth via email/password or Microsoft Entra ID SSO using server-side opaque Bearer-token sessions (SPA and API are separate origins). Access control enforced at retrieval time so users only see chunks/citations from documents tagged to their roles/teams; every query is audit-logged. Open item: data-protection/retention specifics are pending resolution of the NERC CIP vs NIS2/GDPR jurisdiction decision -- flagged, not yet resolved.

### ARCH-002 · approved · source: architecture

Core technology stack decisions with alternatives considered and rationale for each layer.

- Frontend: React 19 (alt: Vue, Angular) -- single mobile-responsive SPA for desktop office staff and field workers on phone/tablet from one codebase; renders streaming chat with inline citations; talks to the API cross-origin via opaque Bearer token, base URL from VITE_API_BASE_URL.
- Backend: FastAPI 0.115 (alt: Flask, Django REST Framework) -- Python backend orchestrates document parsing, OpenAI embeddings/LLM calls, and enforces role/team access control at retrieval time on every query; mainstream Python RAG tooling.
- Database: PostgreSQL 16 + pgvector (alt: standalone vector DB such as Pinecone/Weaviate, OpenSearch) -- single backup-able store for users, roles/teams, document metadata/tags, conversations, audit log, and chunk embeddings, so retrieval honours the same role/team filters as the rest of the data without a separate search cluster; sized for the pilot's hundreds of documents.
- Cloud: AWS (alt: Azure, GCP) -- private VPC networking, encrypted S3, managed RDS PostgreSQL, pinnable region for data residency suited to a security-conscious internal tool; note Azure OpenAI remains the alternative worth weighing for data-residency/no-training guarantees.

### ARCH-003 · approved · source: architecture:components

Nine components make up the system: SPA frontend, API, ingestion worker, Postgres+pgvector, Redis queue, S3 object store, OpenAI, Entra ID, and an SMTP relay.

- frontend (React 19): mobile-responsive chat UI with streaming answers, inline citations, document library, conversation history, admin document/role management; stores the opaque session token, sends Authorization: Bearer on every call.
- api (FastAPI 0.115): auth (email/password + Entra SSO), session issue/revoke, document upload-to-S3 and enqueue, role/team access-control enforcement at retrieval, RAG orchestration, conversation history, audit logging.
- worker (FastAPI 0.115, Celery-based ingestion): consumes Redis jobs, downloads from S3, extracts text (PDF/Word/plain text), chunks it, generates OpenAI embeddings, writes chunks+vectors to Postgres, updates document status (queued/processing/ready/failed).
- database (PostgreSQL 16 + pgvector): single store for users, roles/teams, document metadata/tags, chunks+embeddings, conversations/messages, sessions, audit log.
- queue (Redis 7): background job broker so uploads return immediately and large files ingest asynchronously.
- object_store (Amazon S3): encrypted storage of original uploaded files, separate from the database, linked back by citations.
- openai (OpenAI): generates chunk/question embeddings and grounded conversational answers.
- entra (Microsoft Entra ID): corporate SSO (OIDC) so staff inherit org MFA/password policy.
- smtp (SMTP relay): sends account invitations and password-reset emails via the org's own mail server.

### ARCH-004 · approved · source: architecture:critical_paths

Authenticated login produces a server-side session with an opaque Bearer token; sessions end on sign-out, inactivity, or deactivation; passwords are hashed and sign-in errors are non-disclosing.

Email/password or Entra SSO sign-in produces a server-side session with an opaque token returned in the response body. The SPA stores it and sends Authorization: Bearer on every request. Sessions end on sign-out, idle timeout beyond a configured lifetime, or account deactivation. Passwords are stored only as hashes; failed sign-in returns a generic error that does not disclose whether the email exists. Endpoints: POST /auth/login, GET /auth/sso/login, POST /auth/sso/callback, POST /auth/logout, GET /auth/me. Entities: users, sessions.

### ARCH-005 · approved · source: architecture:critical_paths

Admin document upload is validated, encrypted to S3, queued, and ingested asynchronously by the worker with retry on failure.

An admin uploads a PDF/Word/text file. The API validates the type, streams it to S3 with server-side encryption, creates a document row (status queued) with role/team tags, enqueues an ingestion job, and returns immediately. The worker extracts text, chunks it, embeds each chunk via OpenAI, writes chunks+vectors to PostgreSQL, and marks the document ready or failed (retryable). Endpoints: POST /documents, GET /admin/documents, PATCH /admin/documents/{id}, DELETE /admin/documents/{id}, POST /admin/documents/{id}/retry. Entities: documents, document_role_teams, document_chunks.

### ARCH-006 · approved · source: architecture:critical_paths

Chat answers are grounded, access-controlled by role/team at retrieval time, cited, and fully audit-logged; unanswerable questions get an explicit not-found response.

A signed-in user asks a question. The API computes the user's role/team set, embeds the question, runs a pgvector similarity search filtered to chunks from documents tagged to those roles/teams, builds a grounded prompt, calls OpenAI, and returns a conversational answer with citations limited to permitted documents. If nothing relevant is permitted, it states it could not find an answer. The interaction is written to conversation history and the audit log. Endpoints: POST /chat, GET /conversations, GET /conversations/{id}, GET /admin/audit-logs. Entities: conversations, messages, message_citations, audit_logs.

### ARCH-007 · approved · source: architecture:entities

Data model covers identity/access (users, role_teams, user_role_teams, sessions), documents (documents, document_role_teams, document_chunks), and interaction history (conversations, messages, message_citations, audit_logs).

users(id, email, display_name, password_hash, auth_provider, entra_oid, is_admin, is_active, created_at); role_teams(id, name, description); user_role_teams(user_id, role_team_id); sessions(id, user_id, token_hash, created_at, last_active_at, expires_at, revoked_at); documents(id, name, original_filename, file_type, s3_key, status, version, error_message, uploaded_by, upload_date); document_role_teams(document_id, role_team_id); document_chunks(id, document_id, chunk_index, section, content, embedding, created_at); conversations(id, user_id, title, created_at); messages(id, conversation_id, role, content, created_at); message_citations(id, message_id, document_id, chunk_id, section); audit_logs(id, user_id, occurred_at, question, answer, cited_document_ids, conversation_id).

### ARCH-008 · approved · source: architecture:endpoints

15 REST endpoints cover auth/SSO, document library and admin document management, chat, conversation history, and admin user/audit management.

Auth: POST /auth/login, GET /auth/sso/login, POST /auth/sso/callback, POST /auth/logout, GET /auth/me.
Documents: GET /documents (user library filtered by role/team), POST /documents (admin upload+enqueue), GET /admin/documents (all documents with status), PATCH /admin/documents/{id} (metadata/tags), DELETE /admin/documents/{id}, POST /admin/documents/{id}/retry.
Chat & history: POST /chat (grounded, cited answer with not-found fallback), GET /conversations, GET /conversations/{id} (owner-only).
Admin: GET /admin/users, PATCH /admin/users/{id} (roles/active status; deactivation revokes active sessions), GET /admin/audit-logs (chronological).

### ARCH-009 · approved · source: architecture:deployment_nodes

Deployment topology on AWS: static SPA via S3+CloudFront, API and worker as ECS Fargate containers, RDS for Postgres, Redis as a container or ElastiCache, S3 for documents, plus three external SaaS dependencies.

web-spa: React 19 SPA, static build served via S3 + CloudFront (own origin).
api: FastAPI 0.115, Python 3.12 container on ECS Fargate (own origin).
worker: Ingestion worker (Celery), Python 3.12 container on ECS Fargate.
postgres: PostgreSQL 16 + pgvector, Amazon RDS, encrypted at rest.
redis: Redis 7 queue, redis:7-alpine container on ECS (or ElastiCache).
s3: S3 document bucket with SSE and private access.
openai, entra, smtp: external SaaS/mail dependencies (OpenAI API, Microsoft Entra ID OIDC, organisation SMTP relay).

### ARCH-010 · draft · source: architecture

Open compliance/architecture decision: which regulatory regime (NERC CIP vs NIS2/GDPR) governs data-protection and retention specifics has not yet been decided.

The architecture summary explicitly flags that data-protection/retention specifics are pending the NERC CIP vs NIS2/GDPR jurisdiction decision. No resolution, rationale, or owner is given in the input; this is an unresolved item for human follow-up, not yet an approved decision.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| frontend | Web SPA | React 19 | Mobile-responsive chat UI with streaming answers and inline citations, document library, conversation history, and admin document/role management. Stores the opaque session token and sends it as Authorization: Bearer on every call. | api |
| api | FastAPI Backend | FastAPI 0.115 | Auth (email/password + Entra SSO), session issue/revoke, document upload to S3 and enqueue, role/team access-control enforcement at retrieval, RAG orchestration (retrieve permitted chunks, call OpenAI, return cited answer), conversation history, audit logging. | database, queue, object_store, openai, entra, smtp |
| worker | Ingestion Worker | FastAPI 0.115 | Consumes ingestion jobs from Redis: downloads the file from S3, extracts text (PDF/Word/plain text), chunks it, generates OpenAI embeddings, writes chunks+vectors to PostgreSQL, updates document status (queued/processing/ready/failed). | database, queue, object_store, openai |
| database | PostgreSQL + pgvector | PostgreSQL 16 | Single store for users, roles/teams, document metadata and tags, document chunks and their embeddings (pgvector), conversations/messages, sessions, and the query audit log. | — |
| queue | Redis Queue | Redis 7 | Background job broker so document uploads return immediately and large files are ingested asynchronously. | — |
| object_store | S3 Document Store | Amazon S3 | Encrypted storage of original uploaded PDF/Word/text files, separate from the database, linked back by citations. | — |
| openai | OpenAI Service | OpenAI | Generates embeddings for chunks and questions, and generates grounded conversational answers from retrieved context. | — |
| entra | Microsoft Entra ID | Microsoft Entra ID | Corporate SSO (OIDC) so staff sign in with existing accounts and inherit org MFA/password policy. | — |
| smtp | SMTP Mail Relay | SMTP | Sends account invitations and password-reset emails via the organisation's own mail server. | — |

```mermaid
graph TD
  c_frontend["Web SPA"]
  c_api["FastAPI Backend"]
  c_worker["Ingestion Worker"]
  c_database["PostgreSQL + pgvector"]
  c_queue["Redis Queue"]
  c_object_store["S3 Document Store"]
  c_openai["OpenAI Service"]
  c_entra["Microsoft Entra ID"]
  c_smtp["SMTP Mail Relay"]
  c_frontend --> c_api
  c_api --> c_database
  c_api --> c_queue
  c_api --> c_object_store
  c_api --> c_openai
  c_api --> c_entra
  c_api --> c_smtp
  c_worker --> c_database
  c_worker --> c_queue
  c_worker --> c_object_store
  c_worker --> c_openai
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Authenticated login and session issue

Email/password or Entra SSO sign-in produces a server-side session with an opaque token returned in the response body. The SPA stores it and sends Authorization: Bearer on every request. Sessions end on sign-out, inactivity (idle beyond configured lifetime), or account deactivation. Passwords are stored only as hashes; failed sign-in returns a generic error that does not disclose whether the email exists.

- **Components:** frontend, api, database, entra
- **Modules:** auth.router, auth.sessions, auth.password, auth.entra_oidc, deps.current_user
- **Key functions:** login_password(email, password), login_sso_callback(code, state), issue_session(user_id), validate_bearer(token), revoke_session(token), deactivate_user(user_id)

```mermaid
sequenceDiagram
  participant U as User
  participant F as Web SPA
  participant A as FastAPI
  participant D as PostgreSQL
  U->>F: Enter email and password
  F->>A: POST /auth/login
  A->>D: Fetch user by email
  A->>A: Verify bcrypt hash and is_active
  A->>D: Insert session with hashed opaque token
  A-->>F: 200 token in body
  F->>F: Store token in memory or storage
  F->>A: GET /auth/me with Bearer token
  A->>D: Lookup session, check expiry and revoked
  A-->>F: 200 user profile and roles
```

### Document upload and background ingestion

An admin uploads a PDF/Word/text file. The API validates the type, streams it to S3 with server-side encryption, creates a document row (status queued) with role/team tags, enqueues an ingestion job and returns immediately. The worker extracts text, chunks it, embeds each chunk via OpenAI, writes chunks+vectors to PostgreSQL, and marks the document ready (or failed, retryable).

- **Components:** frontend, api, object_store, queue, worker, database, openai
- **Modules:** documents.router, documents.storage, ingest.tasks, ingest.extract, ingest.chunk, ingest.embed
- **Key functions:** upload_document(file, role_team_ids), validate_file_type(filename, mime), put_s3_encrypted(key, bytes), enqueue_ingest(document_id), run_ingestion(document_id), extract_text(path, file_type), split_chunks(text), embed_chunks(chunks)

```mermaid
sequenceDiagram
  participant Ad as Admin
  participant F as Web SPA
  participant A as FastAPI
  participant S as S3
  participant Q as Redis
  participant W as Worker
  participant O as OpenAI
  participant D as PostgreSQL
  Ad->>F: Select file and role tags
  F->>A: POST /documents multipart
  A->>A: Validate type PDF Word text
  A->>S: Put encrypted object
  A->>D: Insert document status queued and tags
  A->>Q: Enqueue ingest job
  A-->>F: 202 document queued
  W->>Q: Dequeue job
  W->>D: Set status processing
  W->>S: Download file
  W->>W: Extract text and split chunks
  W->>O: Create embeddings
  W->>D: Insert chunks and vectors, set status ready
```

### Chat RAG with access control, citations and audit

A signed-in user asks a question. The API computes the user's role/team set, embeds the question, runs a pgvector similarity search filtered to chunks from documents tagged to those roles/teams, builds a grounded prompt, calls OpenAI, and returns a conversational answer with citations limited to permitted documents. If nothing relevant is permitted, it says it could not find an answer. The interaction is written to conversation history and the audit log.

- **Components:** frontend, api, database, openai
- **Modules:** chat.router, chat.retrieve, chat.generate, chat.citations, audit.log
- **Key functions:** ask(question, conversation_id), user_role_team_ids(user), embed_query(question), retrieve_permitted_chunks(embedding, role_team_ids), build_grounded_prompt(chunks, question), generate_answer(prompt), record_audit(user, question, answer, cited_doc_ids)

```mermaid
sequenceDiagram
  participant U as User
  participant F as Web SPA
  participant A as FastAPI
  participant D as PostgreSQL
  participant O as OpenAI
  U->>F: Type question
  F->>A: POST /chat with Bearer token
  A->>D: Resolve user roles and teams
  A->>O: Embed question
  A->>D: Vector search filtered by permitted tags
  alt No permitted relevant chunks
    A-->>F: Answer not found in available documents
  else Chunks found
    A->>O: Generate grounded answer from chunks
    A->>D: Save message and citations
    A->>D: Write audit entry
    A-->>F: Answer with citations
  end
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| web-spa | React 19 SPA (static hosting, own origin) | Static build served via S3 + CloudFront | CDN edge | dev |
| api | FastAPI 0.115 API (own origin) | Python 3.12 container on ECS Fargate | 1-2 tasks (pilot) | dev |
| worker | Ingestion worker (Celery) | Python 3.12 container on ECS Fargate | 1 task (pilot) | dev |
| postgres | PostgreSQL 16 + pgvector | Amazon RDS for PostgreSQL 16, encrypted at rest | single instance (pilot) | dev |
| redis | Redis 7 queue | redis:7-alpine container on ECS (or ElastiCache) | single node (pilot) | dev |
| s3 | S3 document bucket | Amazon S3 with SSE and private access | managed | dev |
| openai | OpenAI API | External SaaS | managed | dev |
| entra | Microsoft Entra ID | External SaaS (OIDC) | managed | dev |
| smtp | Organisation SMTP relay | External mail server | managed | dev |

| Source | Target | Protocol |
|---|---|---|
| web-spa | api | HTTPS (Authorization: Bearer) |
| web-spa | entra | HTTPS (OIDC redirect) |
| api | postgres | TLS (psql) |
| api | redis | TLS (Redis) |
| api | s3 | HTTPS |
| api | openai | HTTPS |
| api | entra | HTTPS (token exchange) |
| api | smtp | SMTP over TLS |
| worker | redis | TLS (Redis) |
| worker | postgres | TLS (psql) |
| worker | s3 | HTTPS |
| worker | openai | HTTPS |

```mermaid
graph LR
  n_web_spa["web-spa<br/>React 19 SPA (static hosting, own origin)"]
  n_api["api<br/>FastAPI 0.115 API (own origin)"]
  n_worker["worker<br/>Ingestion worker (Celery)"]
  n_postgres["postgres<br/>PostgreSQL 16 + pgvector"]
  n_redis["redis<br/>Redis 7 queue"]
  n_s3["s3<br/>S3 document bucket"]
  n_openai["openai<br/>OpenAI API"]
  n_entra["entra<br/>Microsoft Entra ID"]
  n_smtp["smtp<br/>Organisation SMTP relay"]
  n_web_spa -->|"HTTPS (Authorization: Bearer)"| n_api
  n_web_spa -->|"HTTPS (OIDC redirect)"| n_entra
  n_api -->|"TLS (psql)"| n_postgres
  n_api -->|"TLS (Redis)"| n_redis
  n_api -->|"HTTPS"| n_s3
  n_api -->|"HTTPS"| n_openai
  n_api -->|"HTTPS (token exchange)"| n_entra
  n_api -->|"SMTP over TLS"| n_smtp
  n_worker -->|"TLS (Redis)"| n_redis
  n_worker -->|"TLS (psql)"| n_postgres
  n_worker -->|"HTTPS"| n_s3
  n_worker -->|"HTTPS"| n_openai
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
