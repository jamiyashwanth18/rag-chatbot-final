# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Authenticated login (email/password with optional SSO) and role/team membership governing which documents a user's questions can be answered from, enforced at retrieval time.

Epic goal: ensure internal staff, field workers and admins authenticate before use, sessions end appropriately, and access control at retrieval time restricts answers to permitted documents.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Administrators upload and manage source documents (PDF, Word, plain text) in Amazon S3 and tag each to the roles/teams permitted to see it.

Epic goal: give admins full lifecycle control (upload, tag, update, delete) over the documents that ground chatbot answers.

**Related:** US-004, US-005, US-006

### EPIC-003 · approved · source: planning:EPIC-003

Uploaded documents are processed in the background via a Redis queue: text extracted, chunked, embedded with OpenAI embeddings, and indexed for semantic retrieval.

Epic goal: make ingestion non-blocking and reliable, with visible status and retry, and surface chunks to retrieval scoped by role/team tags once ready.

**Related:** US-007, US-008

### EPIC-004 · approved · source: planning:EPIC-004

Staff and field workers ask natural-language questions and get OpenAI-generated conversational answers grounded strictly in permitted retrieved chunks, with source citations.

Epic goal: reduce hallucination risk on safety- and procedure-critical queries by grounding answers strictly in retrieved, permitted content and showing citations for verification.

**Related:** US-009, US-010, US-011

### EPIC-005 · approved · source: planning:EPIC-005

Staff and field workers can see which documents are available to them, so they understand the chatbot's knowledge scope.

Epic goal: give visibility into the document set available per user's role/team membership.

**Related:** US-012

### EPIC-006 · approved · source: planning:EPIC-006

Users can review their own previous questions, answers and citations within the web app.

Epic goal: let users revisit earlier guidance without re-asking, with history private to its owner.

**Related:** US-013

### EPIC-007 · approved · source: planning:EPIC-007

Query and answer activity is audit-logged for security review and incident investigation, pending confirmation of jurisdiction-specific retention/reporting rules.

Epic goal: record who asked what and which sources were used, applying standard data-protection and audit practices until the operating jurisdiction's specific rules are confirmed.

**Related:** US-014
<!-- sdlc:auto:end narrative -->
