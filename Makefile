.PHONY: ruff ruff-check ruff-format type-check lint all

# Run both ruff check and format check
ruff: ruff-check ruff-format

# Run ruff linter on backend
ruff-check:
	uv run --directory backend ruff check

# Run ruff formatter check on backend
ruff-format:
	uv run --directory backend ruff format --check

# Run ty type checker on backend
type-check:
	uv run --directory backend ty check

# Run all backend quality checks
lint: ruff type-check

# Run everything (lint + tests)
all: lint
	uv run --directory backend pytest -v