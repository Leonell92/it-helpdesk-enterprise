# Enterprise IT Helpdesk

Internal IT support platform for ticket management, role-based access, dashboards, SLA-oriented workflows, and AI-assisted triage. Monorepo: **Next.js** frontend, **FastAPI** backend, **PostgreSQL** data store.

---

## Why this project

Teams need a single place for employees to open issues, for agents to collaborate with context (threads, internal notes, attachments), and for admins to see aggregate health. This codebase ships those flows with JWT auth, RBAC, live activity updates over WebSockets, and optional **Groq**-powered suggestions so agents can move faster without leaving the app.

---

## Features

| Area | What you get |
|------|----------------|
| **Auth & access** | Register / login, JWT sessions, roles: Employee, Support Agent, Admin |
| **Tickets** | Categories, priorities, statuses, assignment, comments, internal notes, attachments |
| **Operations** | Dashboard metrics, searchable ticket list, CSV export, notifications and knowledge base APIs |
| **Realtime** | WebSocket activity stream (`/api/ws/activity`) and ticket updates pushed to the UI |
| **AI (optional)** | Suggestions (`/api/ai/suggest`) and reply draft (`/api/ai/reply-draft`) when `GROQ_API_KEY` is set |

---

## Tech stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, component patterns inspired by shadcn (`frontend/src/components/ui`), Recharts
- **Backend:** FastAPI, SQLAlchemy, Pydantic
- **Database:** PostgreSQL
- **Containers:** Docker Compose for Postgres + optional full-stack builds

---

## Repository layout

```
it-helpdesk-enterprise/
├── frontend/          # Next.js app (port 3000 in dev)
├── backend/           # FastAPI app (port 8000 in dev)
├── docker-compose.yml # Postgres + backend + frontend images
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ and npm (for local frontend)
- **Python** 3.11+ (for local backend)
- **Docker** and Docker Compose (for containerized Postgres or full stack)
- **PostgreSQL** 16+ if you run the database without Docker

---

## Quick start

### 1. Database (Docker)

From the repo root:

```bash
docker compose up -d postgres
```

Default Compose credentials match `backend/.env.example` (`helpdesk_db`, user `postgres`, password `postgres`, port `5432`).

### 2. Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows:** `.venv\Scripts\activate`
- **macOS / Linux:** `source .venv/bin/activate`

Then:

```bash
pip install -r requirements.txt
```

Copy environment file and edit secrets as needed:

- **Windows:** `copy .env.example .env`
- **macOS / Linux:** `cp .env.example .env`

Start the API:

```bash
uvicorn app.main:app --reload
```

API base URL: `http://localhost:8000` — OpenAPI docs: `http://localhost:8000/docs`

Seed demo users (optional):

```bash
python seed.py
```

### 3. Frontend

```bash
cd frontend
```

Copy env and install:

- **Windows:** `copy .env.example .env`
- **macOS / Linux:** `cp .env.example .env`

```bash
npm install
npm run dev
```

App: `http://localhost:3000` — ensure `NEXT_PUBLIC_API_URL` in `frontend/.env` points at your API (default: `http://localhost:8000/api`).

### Demo accounts (after `seed.py`)

| Role | Email | Password |
|------|--------|----------|
| Admin | `admin@company.com` | `Admin@123` |
| Support | `agent@company.com` | `Agent@123` |
| Employee | `employee@company.com` | `Employee@123` |

---

## Full stack with Docker Compose

Ensure `backend/.env` and `frontend/.env` exist (copy from each `.env.example`). Then from the repo root:

```bash
docker compose up --build
```

Services: Postgres, backend on `8000`, frontend on `3000`. Adjust env files for production-like URLs and secrets before deploying.

---

## Environment variables

### Frontend (`frontend/.env`)

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Public API base path the browser calls (e.g. `http://localhost:8000/api`) |

### Backend (`backend/.env`)

| Variable | Purpose |
|----------|---------|
| `APP_NAME` | Application display name |
| `APP_ENV` | Environment name (e.g. `development`) |
| `SECRET_KEY` | JWT signing secret — **use a long random value in production** |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime |
| `DATABASE_URL` | SQLAlchemy URL (see `.env.example` for Postgres driver form) |
| `CORS_ORIGINS` | Allowed browser origins (comma-separated if multiple) |
| `GROQ_API_KEY` | Optional; enables Groq-backed AI endpoints |
| `GROQ_MODEL` | Model id when using Groq |

---

## API reference (high level)

Auth and profile:

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`

Tickets and collaboration:

- `POST /api/tickets` · `GET /api/tickets` · `PATCH /api/tickets/{ticket_id}`
- `POST /api/tickets/{ticket_id}/comments`
- `POST /api/tickets/{ticket_id}/attachments`
- `GET /api/tickets/export/csv`

AI (optional):

- `POST /api/ai/suggest` · `POST /api/ai/reply-draft`

Other:

- `GET /api/dashboard/admin` · `GET /api/knowledge-base` · `GET /api/notifications`
- **WebSocket:** `WS /api/ws/activity`

Interactive schemas: `/docs` (Swagger) and `/redoc` on the running backend.

---

## Production deployment

**Frontend (e.g. Vercel)**  
Deploy the `frontend/` directory. Set `NEXT_PUBLIC_API_URL` to your public API URL including the `/api` path prefix if that is how your backend is mounted.

**Backend (e.g. Railway, Render, Fly.io)**  
Deploy the `backend/` directory. Typical start command:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

Provision PostgreSQL, set `DATABASE_URL`, a strong `SECRET_KEY`, `CORS_ORIGINS` to your frontend origin(s), and optionally `GROQ_API_KEY` / `GROQ_MODEL`.

---

## Roadmap ideas

- Alembic (or equivalent) migrations checked into the repo for repeatable schema upgrades  
- Redis-backed notification fan-out and rate limiting  
- Durable object storage (S3-compatible) for attachments at scale  
- Automated tests (API + critical UI paths) and CI  
- Audit log UI and export (CSV/PDF)

---

## Author

Maintained by [Leonell92](https://github.com/Leonell92).
