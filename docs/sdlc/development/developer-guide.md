# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `49453e6` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
RAG CHATBOT_Final is a Quorq-generated project with two parts in one repo: a Vite + React 19 single-page frontend whose screens were design-approved and currently run on seeded sample data, and a FastAPI backend that, since no architecture was approved when it was generated, ships only a health check and a working auth flow (login/me) plus one stub route per endpoint declared in the approved API spec. The backend persists through SQLAlchemy models with Alembic migrations (PostgreSQL 16 in the approved stack, SQLite by default locally) and reads configuration from environment variables; the frontend talks to it through a generated openapi-fetch client.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the frontend, Vite 6 / React 19 toolchain)
- Python 3.12 (matches backend/Dockerfile)
- pip
- PostgreSQL 16 (for the approved stack / docker-compose db service; SQLite is used by default without it)
- Docker and Docker Compose (optional, to run db and redis-queue via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Copy the example environment file: cp .env.example .env, and fill in any required values
3. (Optional) Start supporting services: docker-compose up -d (starts a Postgres db and a Redis redis-queue container)
4. Backend: cd backend && pip install -r requirements.txt
5. Backend: run the API with uvicorn app.main:app --reload (it applies Alembic migrations and seeds initial users on startup via app/seed.py)
6. Frontend: in a new terminal, cd frontend && npm install
7. Frontend: npm run dev to start the Vite dev server (defaults to calling the API at http://localhost:8000 unless VITE_API_BASE_URL is set)
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying migrations and seeding users on startup |
| frontend dev | `npm run dev` | Starts the Vite dev server for the React SPA (frontend/) |
| frontend build | `npm run build` | Bundles the frontend with Vite (does not typecheck) |
| frontend preview | `npm run preview` | Serves the built frontend bundle locally |
| generate api client | `npm run gen:api` | Exports the backend's OpenAPI schema and regenerates frontend/src/api/schema.ts from it |
| compose services | `docker-compose up -d` | Starts the PostgreSQL db and Redis redis-queue containers defined in docker-compose.yml |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | FastAPI service: app code, Alembic migrations, tests, scripts |
| `backend/app/` | Application package: main entrypoint, models, schemas, auth, database, services, routers |
| `backend/alembic/` | Alembic migration environment and versioned migration scripts |
| `backend/tests/` | Pytest unit and integration tests |
| `backend/scripts/` | Developer scripts: OpenAPI export, smoke test |
| `frontend/` | Vite + React SPA: approved screens, generated API client, config and tests |
| `frontend/src/` | Application source: blocks (UI components), lib (api/navigation/ui helpers), api (generated client/schema), entrypoint |
| `frontend/src/blocks/` | Reusable page/UI building blocks used to compose approved screens |
| `frontend/src/api/` | Generated API client (client.ts) and OpenAPI-derived types (schema.ts) |
| `frontend/e2e/` | Playwright end-to-end specs and support helpers |
| `.devcontainer/` | Devcontainer configuration for a consistent dev environment |
| `.quorq/` | Quorq platform handoff metadata for this generated project |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models are Pydantic ApiModel subclasses that serialize to camelCase JSON (app/api_model.py)
- One FastAPI router per architecture component that owns endpoints (backend/app/routers/)
- Unimplemented endpoints return a typed StubResponse rather than erroring, keeping the service startable and its OpenAPI spec complete
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never SQLAlchemy create_all
- DATABASE_URL env var selects the database; defaults to a local SQLite file so the backend runs with no external dependencies
- Frontend never calls fetch directly; all API calls go through the generated client in src/api/client.ts, regenerated via npm run gen:api
- Session auth token is returned in the /auth/login response body (not a cookie, since frontend and API run on different origins) and stored via localStorage helpers in src/lib/api.ts
- CORS allowed origins are driven by the ALLOWED_ORIGINS env var, falling back to the Vite dev server origins
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests (see backend/TESTING.md for PostgreSQL setup); writes a JUnit report to reports/junit/pytest.xml |
| backend lint | `ruff check .` | Lints the backend Python code |
| backend format | `ruff format .` | Formats the backend Python code |
| frontend unit tests | `npm test` | Runs Vitest component tests beside the components they cover; writes a JUnit report to reports/junit/vitest.xml |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app (a gate the platform runs during development) |
| frontend e2e | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e/; boots backend and frontend automatically unless E2E_BASE_URL is set |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit to typecheck the frontend (not run by the build) |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Frontend requests to the backend are blocked by CORS | Set ALLOWED_ORIGINS to the frontend's origin(s) (comma-separated) before starting the backend; otherwise only the Vite dev server origins are allowed |
| Backend fails at startup with an alembic.ini error | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (the Dockerfile copies both into the image); the app runs migrations on startup and requires them |
| pytest fails to import app | Run pytest from the backend/ directory; backend/pytest.ini sets pythonpath = . so `import app` resolves |
| Running pytest against the default SQLite database doesn't match CI/production behavior | Point DATABASE_URL at a PostgreSQL instance per backend/TESTING.md, e.g. via the docker-compose db service |
| Playwright e2e tests fail to start the backend | Ensure backend dependencies are installed into backend/.venv, since playwright.config.ts invokes .venv/bin/python to boot the API |
<!-- sdlc:auto:end troubleshooting -->
