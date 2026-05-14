# Enterprise IT Helpdesk & Ticket Management System

Production-ready full-stack internal IT support platform with role-based access, analytics dashboards, SLA tracking, ticket collaboration, and AI-assisted support workflows.

## Stack

- Frontend: Next.js App Router + TypeScript + Tailwind CSS
- UI: shadcn-inspired component architecture (`src/components/ui`)
- Backend: FastAPI + SQLAlchemy
- Database: PostgreSQL
- Auth: JWT + RBAC (Employee, Support Agent, Admin)
- Charts: Recharts
- AI: Groq API integration endpoint for triage and troubleshooting suggestions
- Deployment: Vercel (frontend), Railway/Render/Supabase Postgres (backend/db)

## Monorepo Structure

- `frontend/` - Next.js application
- `backend/` - FastAPI application
- `docker-compose.yml` - local full-stack orchestration

## Core Capabilities Implemented

- Secure registration/login with JWT tokens
- Role-based authorization middleware
- Enterprise ticket lifecycle:
  - categories, priorities, statuses
  - assignment and status updates
  - threaded ticket comments (including internal notes)
  - attachments upload endpoint
- Dashboard metrics and trends
- Searchable ticket list API
- Admin-level aggregate analytics endpoint
- Notifications API
- Knowledge base API
- AI endpoint (`/api/ai/suggest`) using Groq or fallback recommendations
- Real-time activity stream via WebSocket (`/api/ws/activity`) plus **instant ticket pushes** when tickets change (no full-page refresh)
- Ticket export endpoint (`/api/tickets/export/csv`)
- Ticket detail workspace with threaded conversation and attachment uploads
- AI reply draft endpoint for agent response acceleration
- Landing page + dashboard UI + auth screens

## Quick Start (Local)

## 1) Database

Run Postgres locally (or use Docker):

```bash
docker compose up -d postgres
```

## 2) Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Seed demo users:

```bash
python seed.py
```

Demo accounts:
- Admin: `admin@company.com` / `Admin@123`
- Support: `agent@company.com` / `Agent@123`
- Employee: `employee@company.com` / `Employee@123`

## 3) Frontend

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

App URL: `http://localhost:3000`
API URL: `http://localhost:8000`

## Environment Variables

### Frontend (`frontend/.env`)

- `NEXT_PUBLIC_API_URL=http://localhost:8000/api`

### Backend (`backend/.env`)

- `APP_NAME`
- `APP_ENV`
- `SECRET_KEY`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `DATABASE_URL`
- `CORS_ORIGINS`
- `GROQ_API_KEY`
- `GROQ_MODEL`

## API Highlights

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/tickets`
- `GET /api/tickets`
- `PATCH /api/tickets/{ticket_id}`
- `POST /api/tickets/{ticket_id}/comments`
- `POST /api/tickets/{ticket_id}/attachments`
- `POST /api/ai/suggest`
- `POST /api/ai/reply-draft`
- `GET /api/dashboard/admin`
- `GET /api/knowledge-base`
- `GET /api/notifications`
- `GET /api/tickets/export/csv`
- `WS /api/ws/activity`

## Production Deployment

## Frontend (Vercel)

- Import `frontend/` as Vercel project
- Set `NEXT_PUBLIC_API_URL` to your deployed backend URL + `/api`

## Backend (Railway/Render)

- Deploy `backend/` as Python service
- Start command:
  - `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Attach PostgreSQL and set `DATABASE_URL`
- Set secure `SECRET_KEY` and optional `GROQ_API_KEY`

## Suggested Next Hardening Steps

- Add Alembic migrations
- Add Redis-backed async notifications
- Add WebSocket event stream
- Add audit trail query UI and export (CSV/PDF)
- Add automated tests (API + UI)
- Add S3-compatible object storage for attachments
