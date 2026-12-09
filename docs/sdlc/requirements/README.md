# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-001 · approved · source: requirements:technology-stack

Product owner approved a fixed technology stack for the pilot: FastAPI backend, AWS cloud, PostgreSQL 16, React 19 frontend. Design must use exactly these, no substitutions.

- Backend: FastAPI 0.115 -- Python-native orchestration of document parsing, embeddings and LLM calls; enforces access-control checks on every retrieval per role/team rules.
- Cloud: AWS -- private networking, encrypted document storage and audit retention for a security-conscious utility; S3 and managed Postgres available, region pinnable for data residency pending jurisdiction decision; platform default for an internal pilot that may later be hardened.
- Database: PostgreSQL 16 -- single store for users, roles/team tags, document metadata, audit log, and (via pgvector) embeddings; avoids a separate search cluster at pilot scale; row-level access controls map to permission-filtered retrieval.
- Frontend: React 19 -- single mobile-responsive web app serving office staff (desktop) and field workers (phone/tablet) from one codebase, consistent with the decision not to build a native app; suits a streaming chat UI with inline citations.

### REQ-SVC-001 · approved · source: requirements:services

Product owner approved the runtime services the chatbot depends on, covering retrieval, generation, storage, background processing, email and authentication.

- Vector store: pgvector (in PostgreSQL, known) -- stores manual/procedure embeddings; keeps retrieval inside existing Postgres access filters.
- AI provider: OpenAI (SaaS, env OPENAI_API_KEY) -- generates grounded conversational answers; Azure OpenAI noted as an alternative for data-residency/no-training guarantees given the safety-critical utility context.
- Embeddings: OpenAI embeddings (SaaS, env OPENAI_API_KEY) -- vectorizes documents and questions; same-provider choice simplifies key management; local embedding model noted as an alternative if document text must never leave own servers.
- File storage: Amazon S3 (SaaS, env AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET) -- stores original uploaded files encrypted, separate from the database.
- Queue: Redis (container redis:7-alpine) -- runs ingestion/chunking/indexing in the background so uploads return immediately.
- Email: SMTP server (SaaS, env SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD) -- supports invitations and password resets via the org's own mail server; SendGrid noted as an alternative.
- Auth: Microsoft Entra ID (custom, env ENTRA_TENANT_ID, ENTRA_CLIENT_ID, ENTRA_CLIENT_SECRET) -- SSO so staff use existing corporate accounts and inherit org password/MFA policy.

### REQ-SCOPE-001 · approved · source: requirements:scope

Pilot scope covers document-grounded Q&A, citations, admin document management and ingestion, library view, history and authentication; it explicitly excludes live operational-system integrations and native/offline mobile support.

In scope: natural-language chat Q&A; answers grounded strictly in uploaded documents; source citations (name/section) per answer; admin document upload (PDF/Word/plain text); document ingestion, chunking and indexing; embeddings-based semantic retrieval; document library listing for staff; conversation history view; authenticated login; OpenAI models for answers; OpenAI embeddings for retrieval; Amazon S3 for storage; Redis queue for background processing.
Out of scope -- not designed or built: live integration with operational systems (MDM, billing, GIS, SCADA, asset management, ticketing); native mobile app and offline access for field workers.
Open question for human confirmation: given the Energy & Utilities domain, confirm the system is intentionally customer-facing/internal-knowledge only and not operational (SCADA/grid) -- the stated scope implies internal knowledge-base use only, not grid or field operational control.

### REQ-FEAT-001 · approved · source: requirements:sign-in-accounts

Covers authentication (email/password and optional SSO), session/sign-out handling, and role/team-based access control that governs document retrieval.

- Sign in with email and password: registered users sign in and reach the chat interface; incorrect credentials keep them signed out.
- Sign in with SSO: when configured, a user can authenticate via the SSO provider and reach the chat interface.
- Sign out and session timeout: sessions end on sign-out, inactivity, or admin deactivation; user must sign in again afterward.
- Roles and teams control access: admins assign one or more roles/teams per user; membership determines which documents can ground answers; changes take effect on the next question.

### REQ-FEAT-002 · approved · source: requirements:asking-questions

Covers the core chat Q&A experience: grounded answers with citations, restricted to permitted documents.

- Ask a question and get an answer: signed-in users ask in plain language and receive a conversational answer built from the most relevant passages of permitted documents.
- Answers grounded in documents only: answers are based strictly on retrieved passages, no outside facts; if no permitted document has a relevant answer, system says it could not find one.
- Source citations on each answer: each answer shows source document name and section/location; every cited document is one the user may see.

### REQ-FEAT-003 · approved · source: requirements:document-library

Covers staff visibility into which documents are available to them.

- See available documents: a signed-in user opens a document library and sees documents tagged to their roles/teams by name; documents tagged only to other roles/teams are not listed.

### REQ-FEAT-004 · approved · source: requirements:conversation-history

Covers a user's ability to revisit their own past questions and answers.

- Review past questions and answers: a user can open their conversation history to revisit earlier questions, answers and accompanying source citations, including from previous sessions.

### REQ-FEAT-005 · approved · source: requirements:managing-documents

Covers administrator capabilities to upload, tag, update and delete the documents that ground the chatbot.

- Upload documents: admins upload PDF, Word or plain-text files which are stored and queued for processing; unsupported types are rejected with a message naming supported formats.
- Tag documents to roles and teams: admins assign role/team tags controlling who can receive answers from a document; an untagged document is not retrievable by non-admins until tagged; updated tags apply to later queries.
- Update and delete documents: admins can edit details or delete documents; a deleted document is removed from the library and no longer used for answers; a replaced document's latest version is what answers are grounded in and cited.

### REQ-FEAT-006 · approved · source: requirements:document-processing

Covers the background pipeline that extracts, chunks and embeds document text for retrieval.

- Background document ingestion: uploads are processed via a queue so the upload screen is never blocked; admins see status (queued, processing, ready, failed) and can retry failures.
- Chunking and embedding for retrieval: text is extracted, split into chunks and embedded; when complete, the document is marked ready and its chunks become available to retrieval within its role/team tags.

### REQ-FEAT-007 · approved · source: requirements:audit-log

Covers recording and administrator review of query activity for security and incident investigation.

- Record query activity: each question and answer generates an audit entry capturing the user, timestamp, question and documents cited/used.
- Review the audit log: an authorised administrator can review recorded query activity in chronological order to monitor usage and investigate incidents.

### NFR-001 · approved · source: requirements:NFR-001

Passwords must be stored only in hashed form, never in plain text, even for administrators.

Critical-infrastructure security rules (NERC CIP/NIS2), hardened access controls: no one, including administrators, can read a user's password; passwords are stored only in hashed form.

### NFR-002 · approved · source: requirements:NFR-002

Sign-in failure messages must not reveal whether an email address is registered.

Critical-infrastructure security rules (NERC CIP/NIS2), hardened access controls: when sign-in fails due to wrong password, the error message must not disclose whether the email belongs to a registered account.

### NFR-003 · approved · source: requirements:NFR-003

Sessions must end on sign-out, inactivity timeout, or admin deactivation, requiring re-authentication.

Critical-infrastructure security rules (NERC CIP/NIS2), access control and monitoring: a signed-in user's session ends on sign-out, after a configured inactivity period, or when an admin deactivates the account; the user must sign in again in any case.

### NFR-004 · approved · source: requirements:NFR-004

Retrieval, answers and citations must be restricted to documents tagged to the user's roles/teams, applied on every question.

Data-protection law for sensitive organisational data, access segregation by role: content from documents a user is not permitted to see must never appear in their answers or sources; membership changes take effect on the user's next question.

### NFR-005 · approved · source: requirements:NFR-005

Each user may view only their own conversation history; no cross-user visibility.

Data-protection law, user data privacy: one user can never see another user's questions, answers or citations history.

### NFR-006 · approved · source: requirements:NFR-006

The AI provider API key must never be exposed to end users or written to logs.

Critical-infrastructure security rules (NERC CIP/NIS2), credential/secrets protection: the hosted LLM and embeddings provider key must be kept secret from end users and absent from logs.

### NFR-007 · approved · source: requirements:NFR-007

Original uploaded documents must be stored encrypted and separate from the application database.

Critical-infrastructure security rules (NERC CIP/NIS2), encrypted storage of sensitive documents: PDF, Word and text originals are stored securely and encrypted, separate from the database (per approved stack, in Amazon S3).

### NFR-008 · approved · source: requirements:NFR-008

Document ingestion must run in the background so uploads return immediately.

Ingestion, chunking and indexing must not block the admin's upload screen, even for large documents; handled via the background queue.

### NFR-009 · approved · source: requirements:NFR-009

The product must be a single mobile-responsive web app usable on desktop, phone and tablet; no native app.

Serves office staff (desktop) and field workers (phone/tablet) from one codebase; no native mobile app is provided.

### NFR-010 · approved · source: requirements:NFR-010

System must support pilot-scale load: roughly tens of users and hundreds of documents.

Target capacity: tens of users, hundreds of documents. Note: domain's typical "high-volume time-series data handling" NFR concerns meter/telemetry data, which is out of scope here (no MDM/SCADA integration); this NFR covers document/user scale only.

### NFR-011 · approved · source: requirements:NFR-011

Audit logging and data handling must follow standard access-control, data-protection and audit practices, with jurisdiction-specific rules flagged as to-be-confirmed.

Critical-infrastructure security rules (NERC CIP/NIS2) and data-protection law, retention/reporting controls: operating jurisdiction and its specific retention and reporting rules are not yet confirmed. Assumption pending human confirmation: which jurisdiction(s) and which specific regulatory reporting/retention requirements apply.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-09

**Capabilities in scope:** Natural-language chat question and answer, Answers grounded strictly in uploaded documents, Source citations (document name/section) on each answer, Admin document upload (PDF, Word, plain text), Document ingestion, chunking and indexing for retrieval, Embeddings-based semantic retrieval, Document library listing for staff, Conversation history view, Authenticated login, OpenAI models for generating answers, OpenAI embeddings for retrieval, Amazon S3 for uploaded document storage, Redis queue for background document processing

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | The core of this product -- receiving a question, retrieving the staff member's permitted document chunks, calling the LLM, and returning a cited answer -- is document and AI orchestration work. FastAPI is Python, which is the native language of the embeddings, document-parsing (PDF/Word) and LLM libraries you will lean on, so that pipeline is built with mainstream, well-supported tools rather than glue code. Its access-control checks on every retrieval directly serve your role/team-based rule that users only see answers from documents they are permitted to read. |
| cloud | AWS | An internal tool for a security-conscious energy & utilities organisation needs private networking, encrypted document storage and audit retention. AWS provides all of that plus S3 for the uploaded manuals and managed Postgres, in a region you can pin for data residency once the NERC CIP vs NIS2/GDPR jurisdiction question is settled. It is the platform's default and the most broadly supported choice for an internal pilot you may later harden. |
| database | PostgreSQL | One database holds your users, roles/team tags, document metadata, the audit log of every query, and -- via the pgvector extension -- the document embeddings used for retrieval. For a pilot of hundreds of documents that keeps the whole system in a single, backup-able store instead of standing up a separate search cluster. Postgres's row-level access controls map cleanly onto your requirement that retrieval is filtered by what each user is permitted to see. |
| frontend | React | Your users split between office staff and field workers who need this to work on a phone or tablet in the field as well as a desktop. React is the platform's standard for building a single mobile-responsive web app that serves both from one codebase -- which matches your decision not to build a native mobile app. A chat interface with streaming answers and inline source citations is exactly the kind of interactive screen React handles well. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Authentication and Access Control

Authenticated login for internal staff, field workers and admins, with role/team membership that governs which documents a user may retrieve answers from. Login is via email/password with an SSO option. Access control is enforced at retrieval time so users only ever receive answers grounded in documents they are permitted to see.

### US-001: Sign in to the chatbot

**Priority:** critical

> As a internal staff member or field worker, I want to sign in to the web application with my credentials, so that I can ask questions and receive answers permitted for my role.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am a registered user with valid email and password | I submit my credentials on the sign-in page | I am authenticated and taken to the chat interface |
| AC-002 | I am on the sign-in page | I submit an incorrect password | I am not signed in and I see an error that does not reveal whether the email exists |
| AC-003 | an SSO provider is configured for the organisation | I choose to sign in with SSO | I am authenticated through the SSO provider and taken to the chat interface |
| AC-004 | user passwords are held by the system | a password is stored | it is stored only in hashed form and never in plain text |

### US-002: Session expiry and sign-out

**Priority:** high

> As a authenticated user, I want my session to end when I sign out or after a period of inactivity, so that an unattended or shared device cannot be used to access documents I am permitted to see.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I am signed in | I choose to sign out | my session ends and I must authenticate again to use the chatbot |
| AC-006 | I am signed in and have been inactive beyond the configured session lifetime | I next make a request | my session is no longer valid and I am required to sign in again |
| AC-007 | an administrator deactivates my account | I next make a request with an existing session | my session is no longer valid and I can no longer access the chatbot |

### US-003: Role/team membership governs document access

**Priority:** critical

> As a administrator, I want each user to belong to one or more roles/teams, so that retrieval only returns documents tagged to roles/teams the user belongs to.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | a user belongs to a set of roles/teams | the user asks a question | only documents tagged to those roles/teams are eligible to be retrieved for the answer |
| AC-009 | a document is tagged only to roles/teams the user does not belong to | the user asks a question whose answer is in that document | that document is not used, not cited, and its content does not appear in the answer |
| AC-010 | an administrator changes a user's role/team membership | the user asks a subsequent question | retrieval reflects the updated membership |

## EPIC-002: Document Management

Administrators upload and manage the source documents (PDF, Word, plain text) that ground the chatbot's answers, and tag each document to the roles/teams allowed to see it. Uploaded files are stored in Amazon S3.

### US-004: Upload documents

**Priority:** critical

> As a administrator, I want to upload PDF, Word and plain-text documents, so that they become source material the chatbot can answer from.

| ID | Given | When | Then |
|---|---|---|---|
| AC-011 | I am an authenticated administrator | I upload a PDF, Word (.doc/.docx) or plain-text file | the file is accepted, stored in Amazon S3, and queued for ingestion |
| AC-012 | I attempt to upload a file in an unsupported format | I submit the upload | the upload is rejected with a message stating the supported formats are PDF, Word and plain text |
| AC-013 | a document has been uploaded | I view it in the document management screen | I can see its name, upload date and current processing status |

### US-005: Tag documents to roles/teams

**Priority:** critical

> As a administrator, I want to tag each document to one or more roles/teams, so that only users in those roles/teams can receive answers drawn from it.

| ID | Given | When | Then |
|---|---|---|---|
| AC-014 | I am managing an uploaded document | I assign one or more role/team tags to it | the tags are saved and used to control retrieval access for that document |
| AC-015 | a document has no role/team tag assigned | a non-admin user asks a question | the document is not retrievable by that user until it is tagged |
| AC-016 | I update the tags on a document | I save the change | subsequent queries respect the updated tags |

### US-006: Manage and remove documents

**Priority:** high

> As a administrator, I want to update metadata for or delete documents, so that outdated or incorrect source material no longer influences answers.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | a document exists in the library | I delete it | it is removed from the library and its indexed content is no longer eligible for retrieval |
| AC-018 | I replace or re-upload a document | processing completes | answers are grounded in the latest indexed version and cite it |

## EPIC-003: Document Ingestion, Chunking and Indexing

Uploaded documents are processed in the background via a Redis queue: text is extracted, split into chunks, embedded using OpenAI embeddings, and indexed so relevant passages can be retrieved semantically at query time. Processing uses the organisation's hosted LLM provider API key.

### US-007: Background ingestion of uploaded documents

**Priority:** critical

> As a administrator, I want uploaded documents to be processed in the background, so that large uploads do not block the interface and documents become searchable once ready.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | a supported document is uploaded | ingestion begins | the work is placed on a Redis queue and processed in the background without blocking the upload screen |
| AC-020 | a document is being processed | I view its status | I see a status such as queued, processing, ready or failed |
| AC-021 | ingestion of a document fails | I view its status | it is shown as failed and I can retry processing |

### US-008: Chunking and embeddings-based indexing

**Priority:** critical

> As a system, I want to split document text into chunks and create embeddings for each chunk, so that semantically relevant passages can be retrieved for a user's question.

| ID | Given | When | Then |
|---|---|---|---|
| AC-022 | a document has been text-extracted | ingestion runs | its text is split into chunks and an embedding is generated for each chunk using OpenAI embeddings |
| AC-023 | the hosted LLM provider requires authentication | embeddings are requested | the configured provider API key (e.g. <openai-api-key>) is used and is never exposed to end users or stored in logs |
| AC-024 | chunks and embeddings have been created | processing completes | the document is marked ready and its chunks are available to retrieval, scoped by the document's role/team tags |

## EPIC-004: Chat Question and Answer with Citations

Staff and field workers ask natural-language questions and receive conversational answers generated by OpenAI models, grounded strictly in retrieved document chunks they are permitted to see, with source citations (document name/section) on each answer to reduce hallucination on safety- and procedure-critical queries.

### US-009: Ask a natural-language question

**Priority:** critical

> As a internal staff member or field worker, I want to ask questions in plain language and get a conversational answer, so that I can quickly find guidance from procedures, manuals and safety documents.

| ID | Given | When | Then |
|---|---|---|---|
| AC-025 | I am signed in and documents I am permitted to see are indexed | I submit a natural-language question | the system retrieves relevant chunks from my permitted documents and returns a conversational answer generated by the OpenAI model |
| AC-026 | I submit a question | retrieval runs | only chunks from documents tagged to my roles/teams are used as context |

### US-010: Answers grounded strictly in retrieved documents

**Priority:** critical

> As a field worker handling safety-critical procedures, I want answers to come only from the retrieved documents, so that I am not given fabricated or ungrounded guidance.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | relevant permitted document chunks are retrieved | an answer is generated | the answer is based strictly on the retrieved content and does not introduce facts outside it |
| AC-028 | no permitted document contains relevant content for my question | the answer is generated | the system states it could not find an answer in the available documents rather than inventing one |

### US-011: Source citations on each answer

**Priority:** critical

> As a internal staff member, I want each answer to show the source documents it was drawn from, so that I can verify the guidance against the original procedure or manual.

| ID | Given | When | Then |
|---|---|---|---|
| AC-029 | an answer is generated from retrieved chunks | the answer is displayed | it shows source citations identifying the document name and section/location for the content used |
| AC-030 | an answer cites a source | I review the citation | the cited document is one I am permitted to see under my role/team membership |

## EPIC-005: Document Library View for Staff

Staff and field workers can see which documents are available to them, so they understand the scope of knowledge the chatbot can draw on.

### US-012: Browse available documents

**Priority:** medium

> As a internal staff member or field worker, I want to see a list of the documents available to me, so that I know what source material the chatbot can answer from.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | I am signed in | I open the document library | I see a list of documents tagged to my roles/teams, with at least each document's name |
| AC-032 | a document is tagged only to roles/teams I do not belong to | I view the document library | that document is not listed |

## EPIC-006: Conversation History

Users can review their previous questions and the answers they received, including citations, within the web application.

### US-013: View conversation history

**Priority:** medium

> As a internal staff member or field worker, I want to review my previous questions and answers, so that I can revisit earlier guidance without re-asking.

| ID | Given | When | Then |
|---|---|---|---|
| AC-033 | I have asked questions in earlier sessions | I open my conversation history | I see my previous questions with their answers and the source citations that accompanied them |
| AC-034 | I am viewing conversation history | I look at another user's activity | I can only see my own conversation history, not other users' |

## EPIC-007: Query Audit Logging

Query and answer activity is audit-logged for security, so the organisation can review who asked what and which sources were used. The operating jurisdiction and its specific retention/reporting rules are not yet confirmed; standard access-control, data-protection and audit practices are assumed.

### US-014: Audit-log query and answer activity

**Priority:** high

> As a security administrator, I want each query and its answer to be recorded in an audit log, so that I can review usage for security and investigate incidents.

| ID | Given | When | Then |
|---|---|---|---|
| AC-035 | a user submits a question and receives an answer | the interaction completes | an audit entry is recorded capturing the user, timestamp, the question, and the documents cited/used |
| AC-036 | audit entries have been recorded | I review the audit log as an authorised administrator | I can see the recorded query activity in chronological order |
| AC-037 | the operating jurisdiction and its retention/reporting rules are not yet confirmed | audit logging is configured | standard data-protection and audit practices are applied and the specific jurisdiction requirements are flagged as to be confirmed |
<!-- sdlc:auto:end epics -->
