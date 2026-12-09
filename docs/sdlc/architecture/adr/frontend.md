<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Angular

## Decision Outcome

Chosen option: React 19, because Single mobile-responsive SPA serving desktop office staff and field workers on phone/tablet from one codebase, rendering streaming chat answers with inline citations. Communicates with the API on a separate origin using an opaque Bearer token read from VITE_API_BASE_URL.

## Consequences

No native mobile/offline app (explicitly out of scope); responsive web must be tested on field devices. Bearer-token storage in the SPA requires care against XSS.
<!-- sdlc:auto:end adr -->