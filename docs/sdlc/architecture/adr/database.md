<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- Standalone vector DB (Pinecone/Weaviate)
- OpenSearch

## Decision Outcome

Chosen option: PostgreSQL 16, because One backup-able store holds users, roles/teams, document metadata/tags, conversations, the query audit log, and chunk embeddings via pgvector, so retrieval honours the same role/team filters as the rest of the data without a separate search cluster. Fits the pilot's hundreds of documents.

## Consequences

pgvector at very large scale would need index tuning or a dedicated vector store; acceptable at pilot scale (tens of users, hundreds of documents).
<!-- sdlc:auto:end adr -->