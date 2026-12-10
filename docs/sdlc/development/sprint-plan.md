# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

EPIC-001 Authentication and Access Control

Capacity: 30 points · Committed: 21

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign in to the chatbot | 8 | backend-agent | — |
| ↳ US-001-T1 | Task | Implement POST /auth/login with password hashing and generic failure message | — | backend-agent | — |
| ↳ US-001-T2 | Task | Implement SSO login flow via Microsoft Entra ID | — | integration-agent | — |
| ↳ US-001-T3 | Task | Build sign-in page with password and SSO options | — | frontend-agent | — |
| ↳ US-001-T4 | Task | Implement session creation and GET /auth/me | — | backend-agent | — |
| US-003 | Story | Role/team membership governs document access | 8 | backend-agent | US-001 |
| ↳ US-003-T1 | Task | Add role_teams and user_role_teams schema and migrations | — | backend-agent | — |
| ↳ US-003-T2 | Task | Implement admin endpoints to manage user role/team membership | — | backend-agent | — |
| ↳ US-003-T3 | Task | Enforce role/team-based filtering in retrieval queries | — | backend-agent | — |
| US-002 | Story | Session expiry and sign-out | 5 | backend-agent | US-001 |

## Sprint 2: Sprint 2

EPIC-002 Document Management

Capacity: 30 points · Committed: 26

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | Upload documents | 8 | backend-agent | US-001 |
| ↳ US-004-T1 | Task | Implement POST /documents upload endpoint with format validation and S3 storage | — | backend-agent | — |
| ↳ US-004-T2 | Task | Add documents schema with status tracking | — | backend-agent | — |
| ↳ US-004-T3 | Task | Build admin document upload screen | — | frontend-agent | — |
| ↳ US-004-T4 | Task | Enqueue ingestion job on Redis queue after upload | — | backend-agent | — |
| US-005 | Story | Tag documents to roles/teams | 5 | backend-agent | US-004, US-003 |
| US-007 | Story | Background ingestion of uploaded documents | 8 | backend-agent | US-004 |
| ↳ US-007-T1 | Task | Implement Redis queue consumer in Ingestion Worker | — | backend-agent | — |
| ↳ US-007-T2 | Task | Implement text extraction for PDF, Word and plain-text files | — | backend-agent | — |
| ↳ US-007-T3 | Task | Implement document status updates and retry endpoint | — | backend-agent | — |
| US-006 | Story | Manage and remove documents | 5 | backend-agent | US-004, US-007 |

## Sprint 3: Sprint 3

EPIC-003 Document Ingestion, Chunking and Indexing + EPIC-004 Chat Question and Answer with Citations

Capacity: 30 points · Committed: 26

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-008 | Story | Chunking and embeddings-based indexing | 8 | backend-agent | US-007 |
| ↳ US-008-T1 | Task | Implement text chunking logic | — | backend-agent | — |
| ↳ US-008-T2 | Task | Integrate OpenAI embeddings API with secure key handling | — | integration-agent | — |
| ↳ US-008-T3 | Task | Store chunks and embeddings in pgvector-backed table | — | backend-agent | — |
| US-009 | Story | Ask a natural-language question | 8 | backend-agent | US-003, US-008 |
| ↳ US-009-T1 | Task | Implement POST /chat with permitted-document retrieval and OpenAI completion call | — | backend-agent | — |
| ↳ US-009-T2 | Task | Build chat UI with streaming answer display | — | frontend-agent | — |
| ↳ US-009-T3 | Task | Wire retrieval filtering by user's role/team tags | — | backend-agent | — |
| US-010 | Story | Answers grounded strictly in retrieved documents | 5 | backend-agent | US-009 |
| US-011 | Story | Source citations on each answer | 5 | backend-agent | US-009 |

## Sprint 4: Sprint 4

EPIC-005 Document Library View for Staff + EPIC-006 Conversation History

Capacity: 30 points · Committed: 8

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-012 | Story | Browse available documents | 3 | frontend-agent | US-003, US-005 |
| US-013 | Story | View conversation history | 5 | backend-agent | US-009, US-011 |

## Sprint 5: Sprint 5

Non-functional requirements and validation

Capacity: 30 points · Committed: 5

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-014 | Story | Audit-log query and answer activity | 5 | backend-agent | US-009, US-001 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
