<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Flask
- Django REST Framework

## Decision Outcome

Chosen option: FastAPI 0.115, because Python backend orchestrates document parsing, OpenAI embeddings/LLM calls, and enforces role/team access control at retrieval time on every query. Native Python ecosystem for RAG keeps the pipeline on mainstream tooling.

## Consequences

Async orchestration and background worker coordination add operational pieces (Celery + Redis); long OpenAI calls need timeouts and streaming handling.
<!-- sdlc:auto:end adr -->