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
# For real account-verification and password-reset OTPs, also configure
# the Gmail SMTP settings described in "Authentication email" below.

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
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USE_TLS` | Gmail SMTP connection settings | For real OTPs |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | Gmail sender and Google App Password | For real OTPs |
| `SMTP_FROM_EMAIL` | From address for authentication email | For real OTPs |
| `SMTP_TIMEOUT_SECONDS` | SMTP connection timeout (default: 10) | No |
| `OTP_EXPIRY_MINUTES` | OTP lifetime (default: 10) | No |
| `OTP_MAX_ATTEMPTS` | Maximum verification attempts (default: 5) | No |
| `OTP_RESEND_COOLDOWN_SECONDS` | Delay between OTP requests (default: 60) | No |
| `PASSWORD_RESET_TOKEN_EXPIRE_MINUTES` | Post-OTP reset-token lifetime (default: 15) | No |

## Authentication email

Registration requires a phone number and email OTP verification. The Generate
OTP button validates the complete registration form, sends the first code, and
opens inline verification on `/register`. Existing accounts must also verify
before signing in; the standalone `/verify-email` page remains available and
login never resends an OTP automatically. Forgot-password uses an emailed OTP
followed by a new-password form; signed-in users can change their password
after confirming the current password. Password changes and resets invalidate
previously issued login tokens.

Admins can create only staff or admin accounts. The admin onboarding form sends
an initial OTP and verifies it inline without replacing the current admin
session. Customer records are visible but completely read-only in admin user
management. The catalogue seed does not create a default admin or credentials.

Email verification allows 10 requests per minute per email and 60 per minute
per IP. Resending allows 3 requests per hour per email and 30 per hour per IP,
with the configured 60-second per-account cooldown still applied. Repeated
clicks and automatic resend-on-login are disabled to avoid consuming these
limits accidentally.

To send real OTPs with the configured Gmail sender:

1. Enable 2-Step Verification on the sender's Google account.
2. Create a Google **App Password** for this application. Do not use the normal
   Gmail password and do not commit the App Password.
3. Set these values in the local or deployment `.env`:

   ```dotenv
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USERNAME=deepakstores2000@gmail.com
   SMTP_PASSWORD=your-google-app-password
   SMTP_FROM_EMAIL=deepakstores2000@gmail.com
   SMTP_USE_TLS=true
   ```

4. Run the Celery worker along with the API. Authentication email is queued
   through RabbitMQ; automated tests mock SMTP and never send real messages.

Configure SMTP before enforcing the verification migration in a deployed
environment, or existing users will be unable to receive their verification
codes. Order/service/enquiry notification tasks remain separate from this real
authentication-email flow.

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
- `POST /api/v1/auth/register` - Register with phone and request email-verification OTP
- `POST /api/v1/auth/login` - Login (verified email required)
- `POST /api/v1/auth/verify-email` - Verify registration OTP and sign in
- `POST /api/v1/auth/resend-verification` - Request another verification OTP
- `POST /api/v1/auth/forgot-password` - Request a password-reset OTP
- `POST /api/v1/auth/verify-reset-otp` - Verify reset OTP and receive a short-lived reset token
- `POST /api/v1/auth/reset-password` - Set a new password with the reset token
- `POST /api/v1/auth/change-password` - Change password while signed in
- `GET /api/v1/me/orders` - Current user's orders
- `GET /api/v1/me/service-requests` - Current user's service requests

### Staff/Admin (require staff role)
- `GET /api/v1/admin/all` - All orders
- `PATCH /api/v1/orders/{id}/status` - Update order status
- `GET /api/v1/admin/dashboard` - Dashboard stats
- CRUD endpoints for products, categories, services

### User administration (admin only)
- `GET /api/v1/auth/admin/users` - Search and paginate customer/staff/admin accounts
- `POST /api/v1/auth/admin/users` - Create an unverified staff/admin account and send its first OTP
- `PATCH /api/v1/auth/admin/users/{id}` - Edit staff/admin accounts only
- `DELETE /api/v1/auth/admin/users/{id}` - Soft-deactivate staff/admin accounts only
- `POST /api/v1/auth/verify-email` - Complete inline onboarding; admin UI discards the new user's token

## Development Workflow

1. Create feature branch: `git switch -c feat/feature-name`
2. Make small, focused commits
3. Run quality checks: `uv run ruff check && uv run ty check && uv run pytest` (backend) / `npm run lint && npm run test` (frontend)
4. Push and open PR
5. CI must pass
6. Self-review and merge

## License

Private project for learning purposes.