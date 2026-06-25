# DocAI Intelligence Platform

A production-grade AI Document Intelligence Platform with OCR, semantic search, PDF annotation, and OpenAI-powered summarization.

## Architecture

```
┌─────────────┐    ┌─────────────────┐    ┌──────────────┐
│  Next.js 14 │───▶│  FastAPI + Async │───▶│  PostgreSQL  │
│  Frontend   │    │  Python Backend  │    │  + pgvector  │
└─────────────┘    └─────────────────┘    └──────────────┘
                           │                      │
                    ┌──────┴──────┐     ┌──────────────────┐
                    │   MinIO     │     │   Redis + Celery  │
                    │  (Storage)  │     │  (Async Tasks)    │
                    └─────────────┘     └──────────────────┘
```

## Features

- **Authentication** — JWT access + refresh tokens, bcrypt password hashing
- **RBAC** — Admin, Editor, Viewer roles with per-document permission overrides
- **Document Upload** — PDF and image support up to 100MB
- **OCR** — Tesseract-based text extraction (with PDF native extraction fallback)
- **AI Summarization** — OpenAI GPT-4o-mini powered document summaries
- **Document Q&A** — Ask questions against document content
- **Full-text Search** — PostgreSQL tsvector with ranking
- **Semantic Search** — OpenAI embeddings + pgvector cosine similarity
- **PDF Annotation** — Page-level highlights, comments, and shapes
- **Document Permissions** — Per-user or per-role access grants
- **Audit Logs** — Every action recorded with IP and user agent
- **Background Processing** — Celery + Redis for async OCR and embedding

## Quick Start

### Prerequisites

- Docker & Docker Compose
- OpenAI API key

### 1. Clone & configure

```bash
cp .env.example .env
```

Edit `.env` and set at minimum:
- `SECRET_KEY` — a random string (≥ 32 chars)
- `OPENAI_API_KEY` — your OpenAI API key
- `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `MINIO_ROOT_PASSWORD`

### 2. Start all services

```bash
docker compose up --build
```

This starts:
- `postgres` (PostgreSQL 16 + pgvector) on port 5432
- `minio` (S3-compatible object storage) on ports 9000/9001
- `redis` on port 6379
- `backend` (FastAPI) on port 8000
- `celery_worker` (background task processor)
- `frontend` (Next.js) on port 3000
- `nginx` (reverse proxy) on port 80

The backend automatically runs `alembic upgrade head` on startup.

### 3. Create the first admin user

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123","full_name":"Admin","role":"admin"}'
```

### 4. Access the application

| Service        | URL                        |
|---------------|----------------------------|
| Frontend       | http://localhost:3000       |
| Backend API    | http://localhost:8000/docs  |
| MinIO Console  | http://localhost:9001       |
| Nginx proxy    | http://localhost            |

## API Reference

Full interactive API docs at **http://localhost:8000/docs**

### Key Endpoints

| Method | Path                              | Description                    |
|--------|-----------------------------------|--------------------------------|
| POST   | /api/v1/auth/register             | Register new user              |
| POST   | /api/v1/auth/login                | Login (returns JWT tokens)     |
| POST   | /api/v1/auth/refresh              | Refresh access token           |
| GET    | /api/v1/auth/me                   | Get current user               |
| POST   | /api/v1/documents                 | Upload document                |
| GET    | /api/v1/documents                 | List documents (paginated)     |
| GET    | /api/v1/documents/{id}            | Get document detail            |
| GET    | /api/v1/documents/{id}/url        | Get presigned download URL     |
| DELETE | /api/v1/documents/{id}            | Delete document                |
| POST   | /api/v1/documents/{id}/summarize  | Generate AI summary            |
| POST   | /api/v1/documents/{id}/ask        | Ask a question                 |
| GET    | /api/v1/search/full-text?q=...    | Full-text keyword search       |
| GET    | /api/v1/search/semantic?q=...     | Semantic (AI) search           |
| POST   | /api/v1/annotations/documents/{id}/annotations | Create annotation |
| GET    | /api/v1/annotations/documents/{id}/annotations | List annotations  |
| GET    | /api/v1/admin/users               | List all users (admin only)    |
| GET    | /api/v1/admin/audit-logs          | View audit logs (admin only)   |
| GET    | /api/v1/admin/stats               | Platform statistics            |

## Development

### Backend (without Docker)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Install Tesseract: brew install tesseract (macOS) / apt install tesseract-ocr
cp ../.env.example ../.env  # edit as needed
alembic upgrade head
uvicorn app.main:app --reload
```

### Frontend (without Docker)

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

### Running migrations

```bash
cd backend
alembic revision --autogenerate -m "description"
alembic upgrade head
```

### Celery worker

```bash
cd backend
celery -A app.tasks.celery_app worker --loglevel=info
```

## Environment Variables

| Variable              | Required | Description                         |
|-----------------------|----------|-------------------------------------|
| SECRET_KEY            | Yes      | JWT signing secret (≥ 32 chars)     |
| OPENAI_API_KEY        | Yes      | OpenAI API key                      |
| DATABASE_URL          | Yes      | Async PostgreSQL URL                |
| SYNC_DATABASE_URL     | Yes      | Sync PostgreSQL URL (Alembic/Celery)|
| REDIS_URL             | Yes      | Redis connection URL                |
| MINIO_ENDPOINT        | Yes      | MinIO host:port                     |
| MINIO_ACCESS_KEY      | Yes      | MinIO access key                    |
| MINIO_SECRET_KEY      | Yes      | MinIO secret key                    |
| POSTGRES_USER         | No       | Default: docai                      |
| POSTGRES_PASSWORD     | Yes      | PostgreSQL password                 |
| POSTGRES_DB           | No       | Default: docai_db                   |
| MAX_FILE_SIZE_MB      | No       | Default: 100                        |
| ACCESS_TOKEN_EXPIRE_MINUTES | No | Default: 30                       |

## Tech Stack

**Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic, Pydantic v2, Celery, pytesseract, pdfplumber, pgvector, OpenAI SDK, boto3 (MinIO), slowapi

**Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, TanStack Query, Zustand, React Hook Form + Zod, react-pdf, Lucide icons

**Infrastructure:** PostgreSQL 16, pgvector, MinIO, Redis 7, Nginx, Docker Compose
