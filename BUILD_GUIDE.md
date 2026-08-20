# Build Guide for a New Graduate

## Recommended pace

- Plan for 12 to 16 weeks at 8 to 12 focused hours per week. A faster pace is possible, but do not skip verification to reach it.
- Work on one phase at a time. Do not start accounts, payments, or deployment before the public catalogue works.
- Build one complete vertical slice before expanding it. For example, create one category, one product API, one product page, and one test before building every category.
- Keep the initial catalogue intentionally small: 10 products and 4 core services are enough for the first demo.
- Demo progress to a real person at the end of every phase. Record feedback before adding the next feature.

## Daily working loop

1. Read the current phase's deliverable and choose one small task that can be completed in a single sitting.
2. Write down the expected user behaviour before coding. For example: "A customer can add a notebook to the cart and see the correct total."
3. Make the smallest implementation that achieves the behaviour.
4. Test the happy path and at least one invalid or failure path.
5. Run formatter, linter, type checks, and relevant tests before committing.
6. Commit a single logical change with an imperative message, for example `Add product catalogue endpoint`.
7. Write a short note in the pull request or issue: what changed, how it was tested, and what remains.

## Python Tooling

Use `uv` for all Python dependency and environment management. Do not use `pip`, `venv`, Poetry, or Conda for this project.

For the backend, use `uv` to create the project, add dependencies, synchronise the environment, and run tools:

```bash
uv init --python 3.12
uv add fastapi "uvicorn[standard]"
uv add --dev ruff ty pre-commit
uv sync --all-groups
uv run ruff check app
uv run ty check
```

## Pre-commit Checks

Install pre-commit hooks before the first backend commit. Hooks must run Ruff linting and formatting, then Ty checks. Fix failures before committing; do not bypass hooks with `--no-verify`.

Create `.pre-commit-config.yaml` in the repository root:

```yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-yaml
      - id: end-of-file-fixer
      - id: trailing-whitespace

  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.11.0
    hooks:
      - id: ruff
        args: [--fix]
      - id: ruff-format

  - repo: local
    hooks:
      - id: ty
        name: ty
        entry: uv run --directory backend ty check
        language: system
        types: [python]
        pass_filenames: false
```

Install and run the hooks with `uv`:

```bash
uv run --directory backend pre-commit install
uv run --directory backend pre-commit run --all-files
```

Configure Ty in `backend/pyproject.toml` for Python 3.12 and the `app` source root:

```toml
[tool.ty.environment]
python-version = "3.12"
root = ["."]

[tool.ty.src]
include = ["app"]

[tool.ty.analysis]
strict-equality-semantics = true
strict-generic-narrowing = true
```

Ty must report no diagnostics. Every function must have typed parameters and a return type. Avoid `Any`; use precise types, protocols, generics, and type narrowing where needed.

## When blocked

1. Reduce the problem to the smallest reproducible case.
2. Read the official documentation and error message before searching for a solution.
3. Write down the attempted commands, error, and expected result.
4. Ask for help with that context. Do not paste secrets, customer data, or the whole project archive.
5. If blocked for more than two focused sessions, defer the feature and continue with a smaller independent task.

## Rules that prevent common beginner mistakes

- Do not code directly on `main`.
- Do not commit `.env`, tokens, passwords, database dumps, uploads, or `node_modules`.
- Do not manually edit an applied database migration. Create a new migration.
- Do not change the database schema without updating models, API schemas, migrations, and tests.
- Do not use a Celery task for a request that needs an immediate response. Create the database record in the API, then queue follow-up work.
- Do not use `sleep` to solve race conditions or task readiness problems.
- Do not add a dependency until its problem and maintenance cost are understood.
- Do not build an abstraction until two real uses require it.
- Do not call an endpoint secure because the frontend hides it. Verify it with an unauthorised request test.
- Do not let AI-generated code enter the project without reading, running, and testing it.

## Suggested pull request size

- Aim for fewer than 400 changed lines per pull request where practical.
- One pull request should solve one user-visible problem or one infrastructure concern.
- Review the diff before opening a pull request. Remove debugging code, unused imports, dead comments, and unrelated formatting changes.
- If a change is too large to review, split it by data model, API, frontend, and deployment work.

## Git and GitHub learning track

Git and GitHub are part of the project, not an optional publishing step. Use Git from the first file onward and push the repository to a private GitHub repository before real shop data is added.

### Required concepts

- Working tree, staging area, local commits, remote repository, branch, pull request, merge, and conflict.
- The difference between `git fetch`, `git pull`, `git merge`, and `git rebase`.
- Why commits are immutable project history and why force-pushing a shared branch is risky.
- Why `.gitignore` prevents new files from being tracked but does not remove files already committed.
- How to inspect history and changes before making a risky operation.

### Required workflow

1. Start every task by updating the local default branch from GitHub.
2. Create a descriptive branch from the default branch, for example `feat/product-catalogue` or `fix/order-stock-check`.
3. Make small commits as a coherent unit of work is completed.
4. Before each commit, run `git status` and `git diff --staged`. Confirm no secrets, generated files, or unrelated changes are included.
5. Push the branch and open a pull request, even when working alone.
6. Write the pull request description with problem, solution, testing, screenshots for UI changes, and known limitations.
7. Review the changed files in GitHub. Leave at least one meaningful self-review comment when a decision needs explanation.
8. Merge only after checks pass. Delete the branch after merge.
9. Update the local default branch before the next task.

### Commands to practise deliberately

| Goal | Commands to learn |
| --- | --- |
| Inspect current work | `git status`, `git diff`, `git diff --staged`, `git log --oneline --graph --all` |
| Create a feature branch | `git switch main`, `git pull --ff-only`, `git switch -c feat/name` |
| Save work | `git add <paths>`, `git commit -m "Add product catalogue endpoint"`, `git push -u origin feat/name` |
| Inspect a commit | `git show <commit>` |
| Update a branch | `git fetch origin`, `git merge origin/main` |
| Recover an uncommitted file change | `git restore <file>` only after inspecting the diff |
| Undo a shared commit safely | `git revert <commit>` |
| Resolve a conflict | inspect conflict markers, edit deliberately, `git add <paths>`, then complete the merge commit |

Do not use `git reset --hard`, `git clean -fd`, `git push --force`, or history rewriting until the consequences are understood and the work is backed up. Never force-push `main`.

### GitHub requirements

- Add a meaningful repository description, topics, and a README with local setup instructions.
- Configure branch protection for `main`: require pull requests and passing CI checks; disable direct pushes.
- Add issue templates for a feature, bug, and operational task.
- Use GitHub Issues or a project board to track the phases and small tasks.
- Link each pull request to its issue using `Closes #<issue-number>`.
- Add Dependabot or another dependency-update process after the first stable release.
- Keep the repository private until secrets are checked and the project is ready to publish.

### Git exercises

Complete these in a disposable practice repository before using real project work:

1. Create a repository, make three commits, push them, and inspect the history on GitHub.
2. Create two branches that change the same line. Merge one branch into the other and resolve the resulting conflict yourself.
3. Commit an intentional mistake, push it, and undo it with `git revert` in a new commit.
4. Add a fake secret to a local file, verify `.gitignore` prevents it being staged, then run `git status` to confirm.
5. Open a pull request, request a review from someone else or self-review it, address a comment in a new commit, and merge it.
6. Use `git bisect` on a deliberately introduced bug to identify the commit that caused it.

Evidence: include a link to the GitHub repository, a clean commit history, at least five focused pull requests, one resolved conflict, one reverted mistake, and CI results in the final portfolio material.

## DevOps learning track

DevOps here means owning how the application is built, configured, deployed, observed, and recovered. The goal is not to operate a complex Kubernetes cluster. The goal is to deploy this application safely and understand every moving part.

### Required concepts

- The difference between a source repository, a Docker image, a running container, a volume, and a network.
- The difference between development, staging, and production environments.
- Configuration versus secrets, and why neither belongs in source code.
- Build once, deploy the same image to each environment.
- CI verifies changes. CD deploys verified changes.
- Logs answer what happened; metrics show trends; traces show a request path across services.
- A backup is only useful after a successful restore test.
- A deployment must have a rollback plan.

### Local Docker requirements

1. Containerise the FastAPI API, React frontend, Celery worker, and Celery Beat separately.
2. Run PostgreSQL, RabbitMQ, and Redis as official Docker images with named volumes.
3. Use Docker Compose profiles or override files to separate development-only tooling from the default stack.
4. Add health checks and make the API wait for database readiness rather than only container startup.
5. Use `docker compose up --build` to start the project and document every exposed port in the README.
6. Use `docker compose logs -f <service>` to diagnose one API request and one failed background task.
7. Prove that a database named volume keeps data after containers restart, then explain why volumes must not replace backups.

### Environment configuration

- Commit `.env.example` with every required variable and safe placeholder values.
- Keep `.env` local and ignored by Git.
- Validate required configuration at application startup using typed settings.
- Use distinct values for local, staging, and production databases, message brokers, Redis instances, cookie settings, CORS origins, and object-storage buckets.
- Rotate a deliberately created development secret once to practise the process.
- Before every push, inspect `git diff --staged` for tokens, passwords, URLs containing credentials, and personal data.

### CI requirements

Use GitHub Actions after the local project works. Each pull request should run:

1. Backend formatting, linting, type checking, and tests.
2. Frontend formatting, linting, type checking, and tests.
3. A migration check against a fresh PostgreSQL service.
4. Docker image builds for the API and frontend.
5. Dependency and secret scanning where available.

Keep the first workflow understandable. Prefer a few explicit jobs over a large reusable workflow framework. Make the build fail on a broken test and use the GitHub Actions log to fix it.

### Staging deployment requirements

- Choose a platform that supports container deployments and managed PostgreSQL. Use managed RabbitMQ and Redis if affordable; otherwise document their operational limits.
- Create a staging environment before production. It must have its own database, broker, Redis, storage bucket or prefix, domain, and secrets.
- Deploy only from the default branch after CI passes. Begin with a manual deployment trigger; automate it only after several successful releases.
- Run Alembic migrations once as a release job, not in every web or worker container startup.
- Verify health endpoint, public catalogue, order creation, worker task, and staff login after every deployment.
- Record the image tag, migration revision, deployment time, and verifier in a release note.

### Production deployment requirements

- Use a custom domain and HTTPS with automatic certificate renewal.
- Set production CORS origins, secure cookie flags, trusted hosts, and environment-specific secrets.
- Use non-root containers and pin application base-image versions.
- Set CPU, memory, and replica limits that fit the selected host.
- Configure a rolling or blue-green deployment if the platform provides it. Otherwise schedule a short maintenance window and communicate it.
- Keep a previous known-good image tag so rollback is a deliberate command, not a rebuild.

### Observability requirements

- Emit structured logs from the API and Celery workers with timestamp, level, request ID or task ID, and exception details.
- Create a dashboard or provider view for API availability, error count, response latency, worker task failures, queue depth, database storage, and low stock.
- Configure an alert for API health failure and repeated task failures. Send alerts to an email or messaging channel that someone will check.
- Add error tracking such as Sentry after the first deployment, with personal data scrubbed from events.
- Practise following one order from API log entry through background notification task completion.

### Backup, restore, and incident exercises

1. Schedule daily PostgreSQL backups with retention appropriate to the hosting provider.
2. Back up object storage or enable bucket versioning for service-request files.
3. Restore a backup into a new temporary database and query a known order. Record date, duration, and result.
4. Stop RabbitMQ locally, submit an order, observe the failure, restore the service, and verify the order record remains intact.
5. Deliberately deploy a harmless broken health check to staging, roll back to the prior image, and write the exact steps taken.
6. Write a one-page runbook for: site down, database unavailable, queue backed up, notification failing, and accidental secret exposure.

### DevOps portfolio evidence

- Dockerfiles and Docker Compose configuration with a documented local startup command.
- A GitHub Actions workflow with successful pull-request runs.
- A simple architecture diagram showing browser, frontend, API, worker, database, RabbitMQ, Redis, object storage, and monitoring.
- Staging deployment instructions and a release checklist.
- One successful backup-restore record and one rollback drill record.
- A short runbook committed under `docs/runbooks/`.

## Learning Milestones and Hard Mode

Core milestones are required for Version 1. Hard-mode tasks are optional exercises that make the project more realistic. Never begin a hard-mode task while a core milestone is broken.

### Milestone A: Foundation

- Core: run the entire local stack with one documented command and show API health from the browser.
- Core: create a migration, apply it to a fresh database, and seed one category.
- Core: explain in your own words why PostgreSQL, RabbitMQ, and Redis are separate services.
- Hard mode: make health checks distinguish liveness from readiness, including a database connectivity check.
- Hard mode: configure CI to build Docker images and run tests in parallel.

### Milestone B: Catalogue

- Core: build the product grid from API data, not hard-coded frontend data.
- Core: make search, empty state, API failure state, and mobile layout work.
- Core: write one API integration test and one frontend component test.
- Hard mode: add cursor pagination and explain why it can be better than offset pagination for large catalogues.
- Hard mode: cache public category responses in Redis and invalidate cache after staff updates.

### Milestone C: Ordering

- Core: create an order and order items in one database transaction.
- Core: reject an order when stock is insufficient.
- Core: show a friendly order confirmation using an order number.
- Hard mode: write a concurrency test proving two checkout requests cannot oversell one remaining item.
- Hard mode: use an idempotency key so retrying the same checkout request does not create two orders.

### Milestone D: Background jobs and uploads

- Core: queue a notification after an order is created and show its result in logs.
- Core: retry a deliberately failed notification without losing the order.
- Core: upload one allowed PDF and reject an oversized or unsupported file.
- Hard mode: configure Celery retry backoff and prove the task does not send duplicate notifications.
- Hard mode: use pre-signed object-storage uploads so large files bypass the API container.

### Milestone E: Security and administration

- Core: protect staff routes and prove a customer receives `403 Forbidden` for them.
- Core: record staff order-status changes in the audit log.
- Core: rate-limit a public enquiry endpoint.
- Hard mode: write a threat model covering authentication, uploads, personal data, staff access, and third-party notifications.
- Hard mode: add a database-backed outbox table so a committed order and its queued notification cannot get out of sync.

### Milestone F: Production operations

- Core: deploy staging with HTTPS and separate staging data.
- Core: restore a database backup into a temporary database.
- Core: identify a failed Celery job, find its error, and retry it safely.
- Hard mode: add OpenTelemetry traces across API request, database work, and Celery task execution.
- Hard mode: set service-level objectives for order creation availability and notification delay, then build alerts for breaches.

### Portfolio evidence

By the end, the developer should be able to show:

- A live staging URL and a production URL when ready.
- A clean README with setup, architecture diagram, environment variables, tests, and deployment instructions.
- A short architecture decision record for PostgreSQL, Celery/RabbitMQ, Redis, authentication, uploads, and hosting choices.
- Screenshots or a short screen recording of the customer and staff flows.
- A test report and at least one example of a bug found and fixed through testing.
- A short post-launch review describing what worked, what was difficult, and what would change next time.
