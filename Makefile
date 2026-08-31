.PHONY: help \
	install \
	ruff ruff-check ruff-format \
	type-check \
	migrate \
	test \
	lint \
	backend-ci \
	frontend-install frontend-lint frontend-build frontend-test frontend-ci \
	docker-build docker-backend docker-frontend \
	all

help:
	@echo "Available commands:"
	@echo ""
	@echo "Backend:"
	@echo "  make install          Install backend dependencies"
	@echo "  make ruff             Run Ruff check and format check"
	@echo "  make ruff-check       Run Ruff linter"
	@echo "  make ruff-format      Check Ruff formatting"
	@echo "  make type-check       Run ty type checker"
	@echo "  make migrate          Run Alembic migrations"
	@echo "  make test             Run backend tests"
	@echo "  make lint             Run backend lint + type checks"
	@echo "  make backend-ci       Run all backend CI checks"
	@echo ""
	@echo "Frontend:"
	@echo "  make frontend-install Install frontend dependencies"
	@echo "  make frontend-lint    Run ESLint"
	@echo "  make frontend-build   Build frontend"
	@echo "  make frontend-test    Run frontend tests"
	@echo "  make frontend-ci      Run all frontend CI checks"
	@echo ""
	@echo "Docker:"
	@echo "  make docker-backend   Build backend Docker image"
	@echo "  make docker-frontend  Build frontend Docker image"
	@echo "  make docker-build     Build both Docker images"
	@echo ""
	@echo "All:"
	@echo "  make all              Run backend, frontend, and Docker checks"

# -------------------------------------------------------------------
# Backend
# -------------------------------------------------------------------

# Install backend dependencies
install:
	uv sync --frozen --all-groups --directory backend

# Run both Ruff check and format check
ruff: ruff-check ruff-format

# Run Ruff linter
ruff-check:
	uv run --directory backend ruff check

# Check Ruff formatting
ruff-format:
	uv run --directory backend ruff format --check

# Run ty type checker
type-check:
	uv run --directory backend ty check

# Run Alembic migrations
migrate:
	uv run --directory backend alembic upgrade head

# Run backend tests
test:
	uv run --directory backend pytest -v

# Run backend quality checks
lint: ruff type-check

# Run everything required for backend CI
backend-ci: install lint migrate test

# -------------------------------------------------------------------
# Frontend
# -------------------------------------------------------------------

# Install frontend dependencies
frontend-install:
	npm ci --prefix frontend

# Run ESLint
frontend-lint:
	npm run lint --prefix frontend

# Build frontend
frontend-build:
	npm run build --prefix frontend

# Run frontend tests
frontend-test:
	npm run test --prefix frontend

# Run everything required for frontend CI
frontend-ci: frontend-install frontend-lint frontend-build frontend-test

# -------------------------------------------------------------------
# Docker
# -------------------------------------------------------------------

# Build backend Docker image
docker-backend:
	docker build -t deepak-stores-backend:test ./backend

# Build frontend Docker image
docker-frontend:
	docker build -t deepak-stores-frontend:test ./frontend

# Build both Docker images
docker-build: docker-backend docker-frontend

# -------------------------------------------------------------------
# All
# -------------------------------------------------------------------

# Run backend and frontend checks
all: backend-ci frontend-ci docker-build
