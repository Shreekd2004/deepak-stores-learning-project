.PHONY: help ruff ruff-check ruff-format type-check lint test all

help:
	@echo "Available commands:"
	@echo "  make ruff          Run Ruff check and format check"
	@echo "  make ruff-check    Run Ruff linter"
	@echo "  make ruff-format   Check Ruff formatting"
	@echo "  make type-check    Run ty type checker"
	@echo "  make lint          Run all quality checks"
	@echo "  make test          Run tests"
	@echo "  make all           Run lint and tests"

# Run both Ruff check and format check
ruff: ruff-check ruff-format

# Run Ruff linter on backend
ruff-check:
	uv run --directory backend ruff check

# Run Ruff formatter check on backend
ruff-format:
	uv run --directory backend ruff format --check

# Run ty type checker on backend
type-check:
	uv run --directory backend ty check

# Run all backend quality checks
lint: ruff type-check

# Run backend tests
test:
	uv run --directory backend pytest -v

# Run everything
all: lint test
