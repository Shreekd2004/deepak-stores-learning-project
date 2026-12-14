# Deepak Stores E-commerce Website

A full-stack e-commerce application for a local multi-service shop, built with professional engineering practices.

## Tech Stack

- **Backend**: FastAPI (Python 3.13), PostgreSQL, SQLAlchemy, Alembic, Celery, RabbitMQ, Redis
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, React Router
- **Testing**: pytest (backend), Vitest + React Testing Library (frontend)
- **Code Quality**: Ruff, Ty, ESLint, Pre-commit hooks
- **Containerization**: Docker, Docker Compose
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`: backend pytest + ruff, frontend lint/test/build, Docker builds)

## Documentation

- [Product specification](docs/product-specification.md): business areas, users, customer experience, functional requirements, and design requirements.
- [Technical design](docs/technical-design.md): architecture, data model, API outline, security, and repository layout.
- [Implementation plan](docs/implementation-plan.md): phased delivery plan from product preparation to production readiness.
- [Build guide](BUILD_GUIDE.md): practical Git, GitHub, DevOps, and portfolio guidance.
- [Quality and operations](docs/quality-and-operations.md): testing strategy, deployment, future enhancements, and Version 1 definition of done.
- [Operations](docs/operations/): deployment guide, backup/restore, monitoring, runbooks, and the Phase 6 accessibility/security review.

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 22+ (for local frontend development)
- Python 3.13+ with uv (for local backend development)

### One-Command Local Development

```bash
# Clone the repository
git clone <repository-url>
cd deepak-stores-learning-project

# Copy environment file
cp .env.example .env
# Edit .env and set a secure JWT_SECRET_KEY (min 32 characters)

# Start all services (API, frontend, worker, beat, PostgreSQL, Redis, RabbitMQ)
docker compose up --build
```

Services will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Health**: http://localhost:8000/health
- **API Docs (dev only)**: http://localhost:8000/docs
- **RabbitMQ Management**: http://localhost:15672 (guest/guest)

### Local Development (without Docker)

#### Backend

```bash
cd backend

# Install uv if not installed
pip install uv

# Create virtual environment and install dependencies
uv sync --all-groups

# Set up test database (requires local PostgreSQL on port 5433)
cp ../.env.example ../.env
# Edit .env with local DATABASE_URL

# Run migrations
uv run alembic upgrade head

# Start API server
uv run uvicorn app.main:app --reload --port 8000

# In separate terminals, start Celery worker and beat:
uv run celery -A app.worker:celery_app worker --loglevel=info
uv run celery -A app.worker:celery_app beat --loglevel=info
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm ci

# Start development server
npm run dev
```

## Testing

### Backend Tests

```bash
cd backend

# Run all tests
uv run pytest -v

# Run with coverage
uv run pytest --cov=app --cov-report=term-missing

# Run specific test file
uv run pytest tests/test_products.py -v
```

### Frontend Tests

```bash
cd frontend

# Run tests once
npm run test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test -- --coverage
```

### Code Quality Checks

```bash
# Backend (run from backend directory or use --directory backend)
uv run ruff check
uv run ruff format --check
uv run ty check

# Frontend
npm run lint
npx tsc -b

# Pre-commit hooks (run from backend directory)
uv run pre-commit run --all-files
```

## Project Structure

```
deepak-stores/
├── backend/
│   ├── app/
│   │   ├── api/v1/         # API routes
│   │   ├── core/           # Config, security, logging, dependencies
│   │   ├── db/             # Database session
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   ├── tasks/          # Celery tasks
│   │   └── main.py         # FastAPI application
│   ├── alembic/            # Database migrations
│   ├── tests/              # pytest tests
│   ├── pyproject.toml      # Project config
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/            # API client & types
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React context providers
│   │   ├── features/       # Feature-specific utilities
│   │   ├── pages/          # Page components
│   │   ├── routes/         # Route configuration
│   │   ├── test/           # Test setup
│   │   └── main.tsx        # Entry point
│   ├── tests/              # Component tests
│   ├── package.json
│   ├── vitest.config.ts
│   ├── Dockerfile
│   ├── Dockerfile.prod       # Production multi-stage build (nginx)
│   └── docker/nginx.conf     # SPA config for the production image
├── deploy/nginx/             # Edge reverse proxy config (HTTPS)
├── docs/operations/          # Deployment, backup, monitoring, runbooks
├── scripts/                  # backup_db.sh, restore_db.sh, load_test.py
├── docker-compose.yml
├── docker-compose.prod.yml
├── .github/workflows/ci.yml
├── .env.example
├── .pre-commit-config.yaml
└── README.md
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET_KEY` | Secret for JWT signing (min 32 chars) | Yes |
| `JWT_ALGORITHM` | JWT algorithm (default: HS256) | No |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry (default: 30) | No |
| `CELERY_BROKER_URL` | RabbitMQ connection string | Yes |
| `CELERY_RESULT_BACKEND` | Redis connection string | Yes |
| `UPLOAD_DIR` | Local upload directory (default: storage) | No |
| `MAX_UPLOAD_SIZE_BYTES` | Max upload size (default: 10MB) | No |
| `ENVIRONMENT` | `development` or `production` (production hides /docs) | No |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | No |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Production database credentials (`docker-compose.prod.yml`) | Prod only |
| `VITE_API_URL` | Public API origin baked into the production frontend build | Prod only |

## Database Migrations

```bash
# Create new migration
cd backend
uv run alembic revision --autogenerate -m "description"

# Apply migrations
uv run alembic upgrade head

# Rollback one migration
uv run alembic downgrade -1
```

## Deployment

### Production (single VPS)

The full production deployment procedure — server provisioning, TLS with
Let's Encrypt, environment variables, the release checklist, and rollback —
is documented in [docs/operations/deployment.md](docs/operations/deployment.md).

Quick reference:

```bash
# Build images and run migrations once as a release job
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm web uv run alembic upgrade head

# Start the stack
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Backups and load testing

```bash
# Daily DB backup with retention (schedule via cron — see docs/operations/backup-and-restore.md)
./scripts/backup_db.sh

# Restore drill into a throwaway database
./scripts/restore_db.sh backups/<dump-file> deepak_stores_restore_test --yes

# Load test (front-end of the catalogue and order path) — run against local/staging only
cd backend && uv run python ../scripts/load_test.py --duration 30 --users 10
```

## API Endpoints

### Public
- `GET /api/v1/products` - List products (with filters, pagination, search)
- `GET /api/v1/products/{slug}` - Product detail
- `GET /api/v1/categories` - List categories
- `GET /api/v1/services` - List services
- `GET /api/v1/services/{slug}` - Service detail
- `POST /api/v1/orders` - Create pickup order (auth required)
- `POST /api/v1/service-requests` - Create service request (auth required)
- `POST /api/v1/uploads` - Upload file (auth required)
- `POST /api/v1/enquiries` - Submit enquiry
- `POST /api/v1/auth/register` - Register
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/me/orders` - Current user's orders
- `GET /api/v1/me/service-requests` - Current user's service requests

### Staff/Admin (require staff role)
- `GET /api/v1/admin/all` - All orders
- `PATCH /api/v1/orders/{id}/status` - Update order status
- `GET /api/v1/admin/dashboard` - Dashboard stats
- CRUD endpoints for products, categories, services

## Development Workflow

1. Create feature branch: `git switch -c feat/feature-name`
2. Make small, focused commits
3. Run quality checks: `uv run ruff check && uv run ty check && uv run pytest` (backend) / `npm run lint && npm run test` (frontend)
4. Push and open PR
5. CI must pass
6. Self-review and merge

## License

Private project for learning purposes.