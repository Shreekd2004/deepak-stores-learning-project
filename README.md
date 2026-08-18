# Deepak Stores E-commerce Website Specification

## 1. Purpose

Build a polished website for a local multi-service shop. The website should help customers discover services, browse products, place orders or enquiries, and contact the shop. It is also a learning project built with professional engineering practices.

The first version must be useful to a real shop without attempting to automate work that needs staff review.

## 2. Business Areas

The shop offers:

1. Printing
2. T-shirt customisation
3. Binding
4. Stationery
5. Books
6. Snacks
7. Photocopying
8. Sports goods
9. Mobile recharge
10. Bank account opening assistance
11. Life insurance policy assistance

## 3. Product Direction

The site is a hybrid of an online catalogue, ordering system, and lead-generation site.

### Commerce products

These have a price, stock, cart, and order flow:

- Stationery
- Books
- Snacks
- Sports goods
- Standard printing or binding packages, if their price is fixed

### Quote-based services

These require files or staff confirmation before final payment:

- Custom printing
- T-shirt customisation
- Binding
- Photocopying

The customer submits requirements and optional files. Staff review the request, set a price, and contact the customer. A later version can add quote approval and online payment.

### Enquiry-only services

Do not collect sensitive identity, banking, or policy information in the first release:

- Mobile recharge
- Bank account opening assistance
- Life insurance policy assistance

The site should collect only name, phone number, preferred contact time, and a short message. It should clearly state that bank and insurance applications are completed through the relevant authorised provider or in person.

## 4. Goals

- Make the shop look trustworthy and easy to use on mobile and desktop.
- Let customers find products and services quickly.
- Let staff manage catalogue items, orders, and enquiries without database access.
- Capture orders and leads reliably.
- Provide a clean foundation for future payments, delivery, WhatsApp notifications, and analytics.
- Teach full-stack development, background jobs, containerisation, tests, and deployment.

## 5. Non-Goals for Version 1

- Online payments.
- Home delivery or real-time delivery tracking.
- Automatic document printing or design editing.
- Storing Aadhaar, PAN, bank account, insurance, card, or recharge credentials.
- Building a marketplace with multiple vendors.
- Native mobile applications.

## 6. Users and Roles

### Visitor

- Browse public pages, products, categories, and services.
- Search the catalogue.
- Add items to a browser-local cart.
- Submit a guest order or service enquiry.

### Customer

- Create an account or sign in.
- Manage profile and saved contact details.
- See orders, service requests, quotes, and their statuses.
- Download only their own uploaded files where appropriate.

### Staff

- View and update orders and enquiries.
- Create a quote for service requests.
- Update stock and fulfilment status.
- Add internal notes that customers cannot see.

### Admin

- All staff access.
- Manage users, products, categories, pricing, services, shop settings, and staff accounts.
- View operational dashboard and audit history.

Use role-based access control. Never rely on a hidden frontend button for authorisation.

## 7. Customer Experience

### Public pages

- Home: shop introduction, featured categories, popular services, trust points, shop hours, location, and contact calls to action.
- Shop: searchable product grid with category, price, and availability filters.
- Product detail: images, description, price, stock state, quantity control, and related products.
- Services: cards for all eleven services with clear flows: buy, request quote, or enquire.
- Service detail: requirements, estimated turnaround, starting price if known, accepted file types, and an enquiry/order form.
- Cart and checkout: item list, pickup details, contact details, and order confirmation.
- About/contact: address, map link, phone, opening hours, and contact form.
- Legal pages: privacy notice, terms, cancellation/return policy, and file-upload policy.

### Core flows

#### Buy a catalogue item

1. Customer browses or searches products.
2. Customer adds products to cart.
3. Customer checks out as guest or signed-in customer.
4. Customer selects shop pickup and submits contact details.
5. Backend creates an order with status `pending_confirmation`.
6. Staff confirms availability and changes status to `confirmed` or `cancelled`.
7. Customer receives an order confirmation and status updates.
8. Customer collects and pays at the shop in Version 1.

#### Request printing, binding, photocopying, or T-shirt customisation

1. Customer selects service and provides requirements.
2. Customer optionally uploads artwork or documents.
3. Backend creates a service request with status `submitted`.
4. Staff reviews it and creates a quote.
5. Customer is notified to contact the shop or approve the quote in a later phase.
6. Staff marks the request as `in_progress`, `ready_for_pickup`, or `completed`.

#### Submit a regulated-service enquiry

1. Customer chooses recharge, bank assistance, or insurance assistance.
2. Customer supplies minimal contact details and consent to be contacted.
3. Backend creates an enquiry with status `new`.
4. Staff contacts the customer and records the outcome.

## 8. Functional Requirements

### Catalogue

- Categories: stationery, books, snacks, sports, and optionally fixed-price services.
- Product fields: name, slug, short and long description, SKU, category, price in paise, images, stock quantity, active state, and featured state.
- Product search by name, SKU, and category.
- Hide inactive products from public results.
- Prevent checkout quantities greater than available stock.
- Store money as integers in the smallest currency unit. Never use floating-point values for prices.

### Orders

- Support guest checkout using name, phone, and optional email.
- Capture a snapshot of product name and price on each order item so later catalogue changes do not alter historic orders.
- Order statuses: `pending_confirmation`, `confirmed`, `ready_for_pickup`, `completed`, `cancelled`.
- Keep a timestamped status history.
- Decrease stock only when an order is confirmed. Restore it when a confirmed order is cancelled.
- Generate a human-friendly order number, for example `DS-20260818-0042`.

### Service requests and uploads

- Service fields: name, description, flow type, starting price, active state, and instructions.
- Request fields: customer contact, service, free-text requirements, requested quantity, status, staff notes, quoted amount, and desired completion time.
- T-shirt request inputs: shirt colour, size, quantity, print placement, and artwork upload.
- Printing inputs: document type, paper size, colour or black-and-white, sides, copies, finishing, and file upload.
- Binding inputs: binding type, page count, copies, cover preference, and file upload.
- Photocopy inputs: paper size, colour or black-and-white, sides, copies, and whether originals will be brought to the shop.
- Allow only expected file types such as PDF, PNG, JPG, and JPEG. Validate extension, MIME type, and maximum size on the server.
- Store uploads outside the application container using object storage in production. In local development, use a mounted local upload volume.
- Do not expose upload paths directly. Provide an authorised download endpoint or time-limited storage URL.

### Enquiries

- Enquiry fields: service type, name, phone, message, preferred contact time, consent timestamp, status, assigned staff member, and internal notes.
- Enquiry statuses: `new`, `contacted`, `resolved`, `closed`.
- Add a visible disclaimer for bank and insurance assistance.

### Back office

- Secure staff login.
- Dashboard showing new orders, pending service requests, low-stock products, and new enquiries.
- CRUD screens for categories, products, services, and shop settings.
- Tables with filter, search, pagination, and status updates for orders, requests, and enquiries.
- Audit log for important staff actions: status changes, stock edits, quote edits, and catalogue changes.

### Notifications

- Send confirmation notifications asynchronously after an order, request, or enquiry is created.
- Version 1 can use email. Keep a notification provider interface so WhatsApp or SMS can be added later.
- Record delivery attempt, provider response, and failure reason.
- Jobs must be idempotent so retries do not send duplicate customer messages.

## 9. Design Requirements

- Mobile-first responsive design; most local customers will use a phone.
- Clean, warm, trustworthy visual system. Use the actual shop name, logo, address, and photos when available.
- Prominent phone, WhatsApp, directions, and opening-hours access.
- Fast pages, legible typography, large tap targets, and simple forms.
- Accessible keyboard navigation, visible focus, form labels, semantic HTML, contrast-aware colours, and useful error messages.
- Do not use stock claims such as "instant delivery" or "secure payments" until the capability exists.

## 10. Technical Architecture

### Frontend: React

- React with TypeScript.
- Vite for local development and production builds.
- React Router for routes.
- A small API client layer that centralises base URL, authentication headers, error handling, and request typing.
- Server-state library such as TanStack Query for API caching, loading, retries, and invalidation.
- React Hook Form plus Zod for client-side form handling and validation.
- Keep the cart in local storage initially. Sync to an account only after account functionality is stable.
- Use component tests for important forms and checkout behaviour.

### API: FastAPI

- Python 3.12+ and FastAPI.
- Pydantic request/response schemas. Do not return SQLAlchemy models directly.
- REST API under `/api/v1`.
- OpenAPI documentation available only in development or protected in production.
- Structured JSON logging with request ID, user ID where available, and error context.
- Central exception handlers that return consistent problem responses.

### Database: PostgreSQL and SQLAlchemy

PostgreSQL is required in addition to the listed stack because Redis is not a relational source of truth.

- SQLAlchemy 2.x ORM with Alembic migrations.
- Async database access is optional. Choose it only if understood; synchronous SQLAlchemy is a sensible beginner-friendly start.
- Use transactions for order confirmation, stock changes, and audit records.
- Add database constraints and indexes, not only application validation.
- Run migrations as an explicit deployment step, never automatically from every API container.

### Background work: Celery, RabbitMQ, Redis

- RabbitMQ is Celery's broker for durable task delivery.
- Redis stores cache data, rate-limit counters, and optionally Celery results. It is not the primary database.
- Celery workers send notifications, process uploaded files, generate reports, and perform cleanup tasks.
- Celery Beat schedules cleanup of abandoned uploads, expired tokens, and routine operational checks.
- Configure retries with exponential backoff and a dead-letter or failure-monitoring approach.

### File storage

- Development: bind-mounted directory such as `./storage/uploads`.
- Production: S3-compatible object storage such as AWS S3, Cloudflare R2, or MinIO.
- Store object key, original filename, content type, size, checksum, uploader, and request association in the database.

### Docker

- `docker compose` services: `web`, `worker`, `beat`, `postgres`, `rabbitmq`, `redis`, and `frontend`.
- Development compose should mount source code and expose ports.
- Production images should be multi-stage, non-root, pinned to known runtime versions, and contain only runtime dependencies.
- Use `.env.example` with non-secret placeholders. Never commit `.env` files or credentials.
- Add health checks for the API, database, RabbitMQ, and Redis.

## 11. Initial Data Model

Start with the following tables. Add fields only when a feature needs them.

| Table | Key fields |
| --- | --- |
| `users` | id, name, email, phone, password_hash, role, is_active, created_at |
| `categories` | id, name, slug, description, is_active, sort_order |
| `products` | id, category_id, name, slug, sku, description, price_paise, stock_quantity, is_active, is_featured |
| `product_images` | id, product_id, storage_key, alt_text, sort_order |
| `orders` | id, order_number, customer_id nullable, customer_name, phone, email nullable, status, subtotal_paise, total_paise, created_at |
| `order_items` | id, order_id, product_id nullable, product_name, sku nullable, unit_price_paise, quantity |
| `order_status_history` | id, order_id, old_status, new_status, changed_by, note, created_at |
| `services` | id, name, slug, flow_type, description, instructions, starting_price_paise nullable, is_active |
| `service_requests` | id, service_id, customer_id nullable, customer_name, phone, email nullable, requirements, status, quoted_amount_paise nullable, staff_notes, created_at |
| `uploads` | id, storage_key, original_filename, content_type, size_bytes, checksum, uploaded_by nullable, service_request_id |
| `enquiries` | id, service_type, name, phone, message, consent_at, status, assigned_to nullable, staff_notes |
| `notifications` | id, channel, recipient, template, payload_json, status, provider_message_id nullable, error_message nullable |
| `audit_logs` | id, actor_id nullable, entity_type, entity_id, action, before_json, after_json, created_at |

Use UUID primary keys for public-facing resources. Consider separate sequential internal numbers only where staff benefits from them.

## 12. API Outline

### Public API

- `GET /api/v1/products`
- `GET /api/v1/products/{slug}`
- `GET /api/v1/categories`
- `GET /api/v1/services`
- `GET /api/v1/services/{slug}`
- `POST /api/v1/orders`
- `POST /api/v1/service-requests`
- `POST /api/v1/uploads`
- `POST /api/v1/enquiries`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/me/orders`
- `GET /api/v1/me/service-requests`

### Staff API

- `GET /api/v1/admin/dashboard`
- CRUD endpoints for products, categories, and services.
- List/detail/update endpoints for orders, service requests, and enquiries.
- `POST /api/v1/admin/service-requests/{id}/quote`
- Inventory adjustment endpoint with mandatory reason.
- `GET /api/v1/admin/audit-logs`

Use pagination on every list endpoint. Define standard query parameters early: `page`, `page_size`, `search`, `status`, `sort`, and `order`.

## 13. Security and Privacy

- Use Argon2 or bcrypt password hashing. Never store plaintext passwords.
- Prefer secure HTTP-only cookies for browser sessions. Configure `Secure`, `HttpOnly`, and `SameSite` correctly in production.
- Apply server-side validation for every input.
- Enforce authorisation on every protected endpoint and every uploaded file access.
- Rate-limit login, registration, upload, and public enquiry endpoints using Redis.
- Configure CORS to only allow the deployed frontend origin.
- Set upload size limits and scan files before staff download if a malware-scanning service is later added.
- Store secrets in environment variables or a deployment secret manager.
- Redact passwords, tokens, personal data, and file contents from logs.
- Collect only the data needed for the stated feature. Provide a contact method for data deletion requests.
- Use HTTPS in production.
- Add backups for PostgreSQL and object storage before accepting real customer data.

## 14. Repository Layout

```text
deepak-stores/
  backend/
    app/
      api/
      core/
      db/
      models/
      schemas/
      services/
      tasks/
      main.py
    alembic/
    tests/
    Dockerfile
  frontend/
    src/
      api/
      components/
      features/
      pages/
      routes/
    tests/
    Dockerfile
  infra/
    compose/
  docker-compose.yml
  .env.example
  spec.md
  README.md
```

Avoid prematurely splitting the backend into microservices. One FastAPI application plus workers is appropriate for this project.

## 15. Implementation Plan

Each phase should end with a working, demoable application and a small pull request where possible.

### Phase 0: Product preparation

1. Confirm the shop name, address, hours, phone number, service prices, pickup policy, and return policy with the shop owner.
2. Take or source real product and shop photographs.
3. Create a spreadsheet for initial categories, products, SKUs, prices, stock, and service options.
4. Write simple content for each service, including what the customer must bring or upload.
5. Decide the supported area, pickup process, and customer-contact channel.

Deliverable: approved content and initial catalogue data.

### Phase 1: Foundation

1. Initialise a monorepo with `backend` and `frontend`.
2. Add `.gitignore`, `.editorconfig`, `.env.example`, and a clear README.
3. Create Docker Compose for PostgreSQL, RabbitMQ, Redis, FastAPI, Celery worker, and React.
4. Add backend health endpoint and frontend home page.
5. Configure SQLAlchemy, Alembic, settings validation, structured logging, and pytest.
6. Add frontend TypeScript, linting, formatting, routing, and a component test runner.
7. Add CI that runs backend tests, frontend checks, and Docker image builds.

Deliverable: one-command local environment and passing CI.

### Phase 2: Public catalogue

1. Create category, product, and image migrations and models.
2. Build staff seed data for a small catalogue.
3. Implement public catalogue API with filtering, search, and pagination.
4. Build home, catalogue, category, and product-detail pages.
5. Add responsive layout, loading states, empty states, and error states.
6. Add API and frontend tests for browsing and product availability.

Deliverable: customers can browse a polished real catalogue.

### Phase 3: Cart and pickup orders

1. Implement cart state persisted in browser local storage.
2. Build cart, checkout, and confirmation pages.
3. Add order, order item, and order history schema.
4. Implement transactional order creation and stock validation.
5. Build order confirmation notification task and notification audit records.
6. Add staff order list and status-update screen.
7. Test duplicate submits, invalid quantities, concurrent stock changes, and cancellations.

Deliverable: staff can receive and fulfil pickup orders.

### Phase 4: Custom services and uploads

1. Create service, service request, and upload data models.
2. Build service landing and detail pages.
3. Implement validation per service type.
4. Add secure local file storage for development and an object-storage abstraction.
5. Implement Celery tasks for file metadata checks and request notifications.
6. Build staff request review, notes, quote, and status workflows.
7. Add customer request-status view for signed-in customers.

Deliverable: printing, T-shirt, binding, and photocopy requests can be submitted and managed.

### Phase 5: Accounts, enquiries, and administration

1. Implement customer registration, login, logout, password reset, and protected customer pages.
2. Add staff/admin roles and authorisation tests.
3. Build enquiry forms for recharge, bank assistance, and insurance assistance with privacy disclaimers.
4. Build admin CRUD for catalogue and services.
5. Add inventory adjustments, low-stock indicators, audit logging, and operational dashboard.
6. Add rate limiting and anti-spam protection to public forms.

Deliverable: staff can run daily operations from the website.

### Phase 6: Production readiness

1. Choose a hosting provider for frontend, API/workers, PostgreSQL, RabbitMQ, Redis, and object storage.
2. Set production environment variables, domains, HTTPS, CORS, backups, and monitoring.
3. Configure error tracking and uptime checks.
4. Load test catalogue and order paths at modest expected traffic.
5. Run accessibility, mobile-device, security, and manual acceptance testing.
6. Write recovery runbooks for failed jobs, failed notifications, bad uploads, database restore, and staff onboarding.

Deliverable: a monitored production launch with operational documentation.

## 16. Build Guide for a New Graduate

### Recommended pace

- Plan for 12 to 16 weeks at 8 to 12 focused hours per week. A faster pace is possible, but do not skip verification to reach it.
- Work on one phase at a time. Do not start accounts, payments, or deployment before the public catalogue works.
- Build one complete vertical slice before expanding it. For example, create one category, one product API, one product page, and one test before building every category.
- Keep the initial catalogue intentionally small: 10 products and 4 core services are enough for the first demo.
- Demo progress to a real person at the end of every phase. Record feedback before adding the next feature.

### Daily working loop

1. Read the current phase's deliverable and choose one small task that can be completed in a single sitting.
2. Write down the expected user behaviour before coding. For example: "A customer can add a notebook to the cart and see the correct total."
3. Make the smallest implementation that achieves the behaviour.
4. Test the happy path and at least one invalid or failure path.
5. Run formatter, linter, type checks, and relevant tests before committing.
6. Commit a single logical change with an imperative message, for example `Add product catalogue endpoint`.
7. Write a short note in the pull request or issue: what changed, how it was tested, and what remains.

### When blocked

1. Reduce the problem to the smallest reproducible case.
2. Read the official documentation and error message before searching for a solution.
3. Write down the attempted commands, error, and expected result.
4. Ask for help with that context. Do not paste secrets, customer data, or the whole project archive.
5. If blocked for more than two focused sessions, defer the feature and continue with a smaller independent task.

### Rules that prevent common beginner mistakes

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

### Suggested pull request size

- Aim for fewer than 400 changed lines per pull request where practical.
- One pull request should solve one user-visible problem or one infrastructure concern.
- Review the diff before opening a pull request. Remove debugging code, unused imports, dead comments, and unrelated formatting changes.
- If a change is too large to review, split it by data model, API, frontend, and deployment work.

### Git and GitHub learning track

Git and GitHub are part of the project, not an optional publishing step. Use Git from the first file onward and push the repository to a private GitHub repository before real shop data is added.

#### Required concepts

- Working tree, staging area, local commits, remote repository, branch, pull request, merge, and conflict.
- The difference between `git fetch`, `git pull`, `git merge`, and `git rebase`.
- Why commits are immutable project history and why force-pushing a shared branch is risky.
- Why `.gitignore` prevents new files from being tracked but does not remove files already committed.
- How to inspect history and changes before making a risky operation.

#### Required workflow

1. Start every task by updating the local default branch from GitHub.
2. Create a descriptive branch from the default branch, for example `feat/product-catalogue` or `fix/order-stock-check`.
3. Make small commits as a coherent unit of work is completed.
4. Before each commit, run `git status` and `git diff --staged`. Confirm no secrets, generated files, or unrelated changes are included.
5. Push the branch and open a pull request, even when working alone.
6. Write the pull request description with problem, solution, testing, screenshots for UI changes, and known limitations.
7. Review the changed files in GitHub. Leave at least one meaningful self-review comment when a decision needs explanation.
8. Merge only after checks pass. Delete the branch after merge.
9. Update the local default branch before the next task.

#### Commands to practise deliberately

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

#### GitHub requirements

- Add a meaningful repository description, topics, and a README with local setup instructions.
- Configure branch protection for `main`: require pull requests and passing CI checks; disable direct pushes.
- Add issue templates for a feature, bug, and operational task.
- Use GitHub Issues or a project board to track the phases and small tasks.
- Link each pull request to its issue using `Closes #<issue-number>`.
- Add Dependabot or another dependency-update process after the first stable release.
- Keep the repository private until secrets are checked and the project is ready to publish.

#### Git exercises

Complete these in a disposable practice repository before using real project work:

1. Create a repository, make three commits, push them, and inspect the history on GitHub.
2. Create two branches that change the same line. Merge one branch into the other and resolve the resulting conflict yourself.
3. Commit an intentional mistake, push it, and undo it with `git revert` in a new commit.
4. Add a fake secret to a local file, verify `.gitignore` prevents it being staged, then run `git status` to confirm.
5. Open a pull request, request a review from someone else or self-review it, address a comment in a new commit, and merge it.
6. Use `git bisect` on a deliberately introduced bug to identify the commit that caused it.

Evidence: include a link to the GitHub repository, a clean commit history, at least five focused pull requests, one resolved conflict, one reverted mistake, and CI results in the final portfolio material.

### DevOps learning track

DevOps here means owning how the application is built, configured, deployed, observed, and recovered. The goal is not to operate a complex Kubernetes cluster. The goal is to deploy this application safely and understand every moving part.

#### Required concepts

- The difference between a source repository, a Docker image, a running container, a volume, and a network.
- The difference between development, staging, and production environments.
- Configuration versus secrets, and why neither belongs in source code.
- Build once, deploy the same image to each environment.
- CI verifies changes. CD deploys verified changes.
- Logs answer what happened; metrics show trends; traces show a request path across services.
- A backup is only useful after a successful restore test.
- A deployment must have a rollback plan.

#### Local Docker requirements

1. Containerise the FastAPI API, React frontend, Celery worker, and Celery Beat separately.
2. Run PostgreSQL, RabbitMQ, and Redis as official Docker images with named volumes.
3. Use Docker Compose profiles or override files to separate development-only tooling from the default stack.
4. Add health checks and make the API wait for database readiness rather than only container startup.
5. Use `docker compose up --build` to start the project and document every exposed port in the README.
6. Use `docker compose logs -f <service>` to diagnose one API request and one failed background task.
7. Prove that a database named volume keeps data after containers restart, then explain why volumes must not replace backups.

#### Environment configuration

- Commit `.env.example` with every required variable and safe placeholder values.
- Keep `.env` local and ignored by Git.
- Validate required configuration at application startup using typed settings.
- Use distinct values for local, staging, and production databases, message brokers, Redis instances, cookie settings, CORS origins, and object-storage buckets.
- Rotate a deliberately created development secret once to practise the process.
- Before every push, inspect `git diff --staged` for tokens, passwords, URLs containing credentials, and personal data.

#### CI requirements

Use GitHub Actions after the local project works. Each pull request should run:

1. Backend formatting, linting, type checking, and tests.
2. Frontend formatting, linting, type checking, and tests.
3. A migration check against a fresh PostgreSQL service.
4. Docker image builds for the API and frontend.
5. Dependency and secret scanning where available.

Keep the first workflow understandable. Prefer a few explicit jobs over a large reusable workflow framework. Make the build fail on a broken test and use the GitHub Actions log to fix it.

#### Staging deployment requirements

- Choose a platform that supports container deployments and managed PostgreSQL. Use managed RabbitMQ and Redis if affordable; otherwise document their operational limits.
- Create a staging environment before production. It must have its own database, broker, Redis, storage bucket or prefix, domain, and secrets.
- Deploy only from the default branch after CI passes. Begin with a manual deployment trigger; automate it only after several successful releases.
- Run Alembic migrations once as a release job, not in every web or worker container startup.
- Verify health endpoint, public catalogue, order creation, worker task, and staff login after every deployment.
- Record the image tag, migration revision, deployment time, and verifier in a release note.

#### Production deployment requirements

- Use a custom domain and HTTPS with automatic certificate renewal.
- Set production CORS origins, secure cookie flags, trusted hosts, and environment-specific secrets.
- Use non-root containers and pin application base-image versions.
- Set CPU, memory, and replica limits that fit the selected host.
- Configure a rolling or blue-green deployment if the platform provides it. Otherwise schedule a short maintenance window and communicate it.
- Keep a previous known-good image tag so rollback is a deliberate command, not a rebuild.

#### Observability requirements

- Emit structured logs from the API and Celery workers with timestamp, level, request ID or task ID, and exception details.
- Create a dashboard or provider view for API availability, error count, response latency, worker task failures, queue depth, database storage, and low stock.
- Configure an alert for API health failure and repeated task failures. Send alerts to an email or messaging channel that someone will check.
- Add error tracking such as Sentry after the first deployment, with personal data scrubbed from events.
- Practise following one order from API log entry through background notification task completion.

#### Backup, restore, and incident exercises

1. Schedule daily PostgreSQL backups with retention appropriate to the hosting provider.
2. Back up object storage or enable bucket versioning for service-request files.
3. Restore a backup into a new temporary database and query a known order. Record date, duration, and result.
4. Stop RabbitMQ locally, submit an order, observe the failure, restore the service, and verify the order record remains intact.
5. Deliberately deploy a harmless broken health check to staging, roll back to the prior image, and write the exact steps taken.
6. Write a one-page runbook for: site down, database unavailable, queue backed up, notification failing, and accidental secret exposure.

#### DevOps portfolio evidence

- Dockerfiles and Docker Compose configuration with a documented local startup command.
- A GitHub Actions workflow with successful pull-request runs.
- A simple architecture diagram showing browser, frontend, API, worker, database, RabbitMQ, Redis, object storage, and monitoring.
- Staging deployment instructions and a release checklist.
- One successful backup-restore record and one rollback drill record.
- A short runbook committed under `docs/runbooks/`.

## 17. Learning Milestones and Hard Mode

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

## 18. Testing Strategy

- Backend unit tests: validation, pricing, status transitions, permissions, and task idempotency.
- Backend integration tests: API endpoints against a temporary PostgreSQL database and RabbitMQ/Redis where relevant.
- Frontend component tests: product cards, filters, checkout form, service forms, and error states.
- End-to-end tests: browse, order, staff confirm, service request, quote, and enquiry workflows.
- Migration tests: apply all Alembic migrations to a clean database.
- Manual tests: iPhone-sized viewport, slow network, keyboard-only navigation, screen reader smoke test, and staff workflow.

Minimum acceptance rules:

- A customer cannot order more stock than is available.
- A public user cannot read another customer's order, request, or upload.
- A non-staff user cannot access staff APIs.
- A successful order or request creates no more than one confirmation notification after retries.
- Every staff status or stock change has an audit record.

## 19. Deployment and Operations

- Environments: local, staging, production.
- Use staging for migrations and realistic manual testing before production deployment.
- Deploy database migrations once per release, then deploy API and workers.
- Monitor API error rate, latency, queue depth, task failures, database connection use, disk/object storage use, and low stock.
- Back up PostgreSQL daily and verify restores regularly.
- Keep product images and uploads in versioned object storage with a documented retention policy.
- Document who can access production and how access is revoked when staff leave.

## 20. Future Enhancements

- UPI/payment gateway after legal, accounting, and refund flows are understood.
- WhatsApp or SMS notifications.
- Customer quote approval and deposit collection.
- Delivery zones and delivery charges.
- Barcode-based inventory updates.
- Product import/export using CSV.
- Offers, coupons, and seasonal catalogues.
- Multi-language support, starting with the languages spoken by local customers.
- Analytics dashboard using privacy-respecting event tracking.
- PWA features for installability and offline catalogue access.

## 21. Definition of Done for Version 1

Version 1 is complete when:

- The live site clearly presents every listed shop service.
- Customers can browse real products and submit pickup orders.
- Customers can submit printing, binding, photocopying, and T-shirt requests with controlled file uploads.
- Customers can submit minimal-data enquiries for recharge, bank assistance, and insurance assistance.
- Staff can securely manage products, stock, orders, requests, quotes, and enquiries.
- The application is responsive, accessible at a basic standard, tested, containerised, backed up, monitored, and deployed over HTTPS.
- No sensitive banking, insurance, or identity data is collected by the site.
