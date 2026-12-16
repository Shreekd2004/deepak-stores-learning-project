# Implementation Plan

Each phase ends with a working, demoable application and a small pull request where practical.

## Phase 0: Product Preparation

1. Confirm the shop name, address, hours, phone number, service prices, pickup policy, and return policy with the owner.
2. Take or source real product and shop photographs.
3. Create a spreadsheet for categories, products, SKUs, prices, stock, and service options.
4. Write content for each service, including what the customer must bring or upload.
5. Decide the supported area, pickup process, and customer-contact channel.

Deliverable: approved content and initial catalogue data.

Before implementation, keep the first catalogue small: around ten products and four core services are enough for a useful demo. Confirm pickup and return policies in writing so the site does not make promises staff cannot fulfil.

## Phase 1: Foundation

1. Initialise a monorepo with `backend` and `frontend`.
2. Add `.gitignore`, `.editorconfig`, `.env.example`, and a clear README.
3. Create Docker Compose for PostgreSQL, RabbitMQ, Redis, FastAPI, Celery worker, and React.
4. Add a backend health endpoint and frontend home page.
5. Configure SQLAlchemy, Alembic, settings validation, structured logging, and pytest.
6. Add frontend TypeScript, linting, formatting, routing, and a component test runner.
7. Add CI for backend tests, frontend checks, and Docker image builds.

Deliverable: one-command local environment and passing CI.

The foundation is complete only when a new developer can start the stack from documented instructions, open the health endpoint, and run the initial test suite without relying on undocumented local setup.

## Phase 2: Public Catalogue

1. Create category, product, and image migrations and models.
2. Build staff seed data for a small catalogue.
3. Implement public catalogue API filtering, search, and pagination.
4. Build home, catalogue, category, and product-detail pages.
5. Add responsive layout, loading states, empty states, and error states.
6. Add API and frontend tests for browsing and product availability.

Deliverable: customers can browse a polished real catalogue.

Build one complete vertical slice before expanding: one category, one product model, one API endpoint, one product page, and one test. Add loading, empty, and failure states alongside the happy path.

## Phase 3: Cart and Pickup Orders

1. Implement cart state persisted in browser local storage.
2. Build cart, checkout, and confirmation pages.
3. Add order, order item, and order history schema.
4. Implement transactional order creation and stock validation.
5. Build order-confirmation notification tasks and notification audit records.
6. Build staff order list and status-update screens.
7. Test duplicate submits, invalid quantities, concurrent stock changes, and cancellations.

Deliverable: staff can receive and fulfil pickup orders.

Order creation must reject insufficient stock without creating partial records. Test concurrent attempts to buy the last item, duplicate checkout submissions, cancellation after confirmation, and notification retries.

## Phase 4: Custom Services and Uploads

1. Create service, service-request, and upload data models.
2. Build service landing and detail pages.
3. Implement validation for each service type.
4. Add secure local development storage and an object-storage abstraction.
5. Implement Celery tasks for file metadata checks and request notifications.
6. Build staff request review, notes, quote, and status workflows.
7. Add customer request-status views for signed-in customers.

Deliverable: printing, T-shirt, binding, and photocopy requests can be submitted and managed.

Do not put slow file processing in the request-response path. Create the request in the API, then queue metadata checks and notifications after the database transaction completes.

## Phase 5: Accounts, Enquiries, and Administration

1. Implement customer registration, login, logout, password reset, and protected pages. Include required registration phone numbers, OTP email verification for new and existing accounts, OTP password reset, authenticated password changes, and session invalidation after password changes. **Repository implementation added 2026-12-15; real Gmail delivery requires SMTP App Password configuration and manual acceptance.** Registration now keeps initial OTP generation and verification inline on `/register`.
2. Add staff and admin roles with authorisation tests. Admin user management creates staff/admin accounts only, verifies them inline with email OTP, and treats customer records as read-only. Admin onboarding must not replace the current admin browser session.
3. Build recharge, bank-assistance, and insurance-assistance forms with privacy disclaimers.
4. Build admin CRUD for catalogue and services.
5. Add inventory adjustments, low-stock indicators, audit logging, and an operational dashboard.
6. Add rate limiting and anti-spam protection to public forms. Email verification and resend limits use per-email buckets with broader IP ceilings so separate accounts do not consume one another's allowance.

Deliverable: staff can run daily operations from the website.

Add permission tests for every staff route. Verify that hiding an admin control in the frontend is never the only protection.

## Phase 6: Production Readiness

**Status (2026-10-04): repository-side work complete; live deployment and manual acceptance pending.**

1. Choose hosting for the frontend, API and workers, PostgreSQL, RabbitMQ, Redis, and object storage.
2. Set production variables, domains, HTTPS, CORS, backups, and monitoring.
3. Configure error tracking and uptime checks.
4. Load-test catalogue and order paths at modest expected traffic.
5. Run accessibility, mobile-device, security, and manual acceptance testing.
6. Write recovery runbooks for failed jobs, notifications, bad uploads, database restore, and staff onboarding.

Deliverable: a monitored production launch with operational documentation.

Run migrations once per release as an explicit deployment job. Practise restoration and rollback before accepting real shop data.
