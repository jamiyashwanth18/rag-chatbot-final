<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-09

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Azure
- GCP

## Decision Outcome

Chosen option: AWS, because Provides private VPC networking, encrypted S3 for original documents, managed RDS PostgreSQL, and a pinnable region for data residency suited to a security-conscious energy & utilities internal tool. Note Azure OpenAI remains the alternative worth weighing for data-residency/no-training guarantees.

## Consequences

If the confirmed jurisdiction mandates Azure OpenAI or EU-only hosting, the AI provider path and region choices must be revisited; flagged with the NERC CIP vs NIS2/GDPR decision.
<!-- sdlc:auto:end adr -->