# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `422b398` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
RAG CHATBOT_Final is a generated two-part application: a FastAPI 0.115 backend and a Vite + React 19 frontend, built toward an approved architecture for a RAG chatbot. The frontend is a fully approved SPA (sign-in, chat, document library, admin documents, admin users, audit log) that currently runs on seeded sample data rather than live calls. The backend has only its authentication/session slice implemented for real (login, logout, /auth/me, Entra ID SSO, admin user/role-team management) plus a health check; every other route the API spec declares is a typed stub returning a placeholder body until implemented. Data is modelled with SQLAlchemy and migrated with Alembic (SQLite by default, PostgreSQL 16 in the approved stack and for tests), and the OpenAPI contract is exported from the backend and turned into a typed client consumed by the frontend.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (per backend/Dockerfile)
- Node.js (for Vite 6 / React 19 / TypeScript 5.6 toolchain)
- pip and a Python virtual environment
- Docker and docker-compose (for local PostgreSQL and Redis via docker-compose.yml)
- PostgreSQL 16 for the approved stack and for running backend tests (see TESTING.md); SQLite is used by default for plain local runs
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Copy .env.example to .env and fill in values as needed (ALLOWED_ORIGINS for CORS, SESSION_INACTIVITY_MINUTES, and ENTRA_TENANT_ID/ENTRA_CLIENT_ID/ENTRA_CLIENT_SECRET/ENTRA_REDIRECT_URI if Entra ID SSO is required)
3. cd backend
4. pip install -r requirements.txt
5. uvicorn app.main:app --reload   # runs Alembic migrations and seeds initial users on startup
6. In a new terminal: cd frontend
7. npm install
8. npm run dev
9. (optional) docker compose up -d   # from repo root, starts a local PostgreSQL and Redis if the backend needs them instead of SQLite
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Runs the FastAPI backend locally (from backend/), applying Alembic migrations and seeding users on startup. |
| frontend dev | `npm run dev` | Starts the Vite dev server for the React SPA (from frontend/). |
| frontend build | `npm run build` | Bundles the frontend app with Vite; does not typecheck. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI document and regenerates the typed frontend API client (openapi-fetch). |
| local services | `docker compose up -d` | Starts PostgreSQL 16 and Redis containers defined in docker-compose.yml for local development. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: entrypoint, auth, models, schemas, routers, and Alembic migrations. |
| `backend/app` | Application code: main.py entrypoint, auth.py (login/session logic), models.py, schemas.py, routers/, services.py, seed.py. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts that define the database schema. |
| `backend/tests` | Unit and integration tests (pytest) for auth, sessions, SSO, and admin user access. |
| `backend/scripts` | Utility scripts, including export_openapi.py (used by npm run gen:api) and smoke.py. |
| `frontend` | Vite + React SPA implementing the approved screen designs. |
| `frontend/src` | Application source: screens/, blocks/ (reusable UI components), lib/ (API client helpers, brand/theme, icons), api/ (generated OpenAPI client and schema). |
| `frontend/e2e` | Playwright end-to-end acceptance tests. |
| `frontend/coverage` | Generated Vitest coverage output (coverage-summary.json). |
| `.devcontainer` | Dev container configuration for a consistent development environment. |
| `.quorq` | Quorq platform project metadata (handoff and project-start records). |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models are Pydantic ApiModel subclasses (app/api_model.py) that serialize to camelCase JSON.
- One router per architecture component (auth, sso, admin_users), each mounted in app/main.py with its own URL prefix and OpenAPI tag.
- Unimplemented endpoints return a typed StubResponse rather than raising, keeping the service startable and the OpenAPI contract complete ahead of implementation.
- Domain errors are centralized as named constants in app/errors.py exposing .as_exception() and .openapi(), referenced in router `responses=` declarations.
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never SQLAlchemy create_all; the app runs migrations on startup.
- Frontend screens live one-per-file under src/screens/, composed from shared building blocks in src/blocks/ and a shared component/icon vocabulary in src/lib/ui.tsx and src/lib/icons.tsx.
- Brand styling is centralized as tokens in src/lib/brand.ts and CSS variables in src/index.css, referenced via var(--brand-*) rather than hard-coded styles.
- The frontend API client (src/api/client.ts, src/api/schema.ts) is generated from the backend's OpenAPI document via npm run gen:api and should not be hand-edited.
- Backend and frontend tests are colocated with the code they cover (backend/tests/unit, backend/tests/integration; frontend component tests beside their components, e2e specs under frontend/e2e).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests; requires PostgreSQL for full coverage (see TESTING.md). |
| backend lint | `ruff check .` | Lints the backend Python code. |
| backend format | `ruff format .` | Formats the backend Python code. |
| frontend unit tests | `npm test` | Runs Vitest component tests under frontend/src. |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit to check frontend types (not run as part of build). |
| frontend e2e | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e, building/serving the app or hitting E2E_BASE_URL if set. |
| install e2e browser | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs before running e2e tests. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| pytest fails to connect to a database | Backend tests require PostgreSQL (see TESTING.md); start one with `docker compose up -d` from the repo root and point DATABASE_URL at it, or consult TESTING.md for the expected setup. |
| RuntimeError: alembic.ini is missing beside app/ on startup | Ensure alembic.ini and the alembic/ directory are present next to backend/app (the Dockerfile copies both); restore them if deleted. |
| Frontend API calls are blocked by CORS | Set ALLOWED_ORIGINS in the backend environment to include the frontend's origin (defaults to http://localhost:5173 and http://127.0.0.1:5173 in development). |
| POST /auth/sso/callback always returns a 400 (SSO_EXCHANGE_FAILED) | Set ENTRA_TENANT_ID, ENTRA_CLIENT_ID, ENTRA_CLIENT_SECRET and ENTRA_REDIRECT_URI in the backend environment (see .env.example); without them the authorize URL builds but Microsoft refuses the code exchange. |
| Frontend screens show seeded sample data instead of real results | This is expected: the approved screens were generated to run on seeded data and are not yet wired to the backend's (mostly stubbed) endpoints. |
<!-- sdlc:auto:end troubleshooting -->
