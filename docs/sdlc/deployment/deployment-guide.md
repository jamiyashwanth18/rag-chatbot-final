# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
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
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
_Not deployed yet._
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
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
<!-- sdlc:auto:end topology -->
