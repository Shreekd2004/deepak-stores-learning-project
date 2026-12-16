# Technical Design

## Frontend: React

- React with TypeScript and Vite.
- React Router for routes.
- A small API client that centralises base URL, authentication headers, errors, and request typing.
- A server-state library such as TanStack Query for caching, loading, retries, and invalidation. **As implemented (Phase 5.5):** TanStack Query not adopted; hand-rolled fetch helpers + component state are a deliberate minimal choice. Revisit if data flows get complex.
- React Hook Form and Zod for forms and validation. **As implemented (Phase 5.5):** not adopted; forms use plain controlled state + server-side validation as the authority.
- Keep the cart in local storage initially. Sync it to accounts only after account functionality is stable.
- Add component tests for important forms and checkout behaviour.

## API: FastAPI

- Python 3.12+ and FastAPI.
- Pydantic request and response schemas. Do not return SQLAlchemy models directly.
- REST API under `/api/v1`.
- OpenAPI documentation available only in development or protected in production.
- Structured JSON logging with request ID, user ID where available, and error context.
- Central exception handlers returning consistent problem responses.

### API Behaviour

- Define request and response schemas independently from persistence models.
- Return predictable validation and authorisation errors so the frontend can show useful messages.
- Require authenticated ownership checks for customer orders, service requests, and uploads.
- Require staff or admin permissions for administration APIs.
- Treat stock confirmation, status history, audit records, and notification scheduling as a coherent business operation.

## Database: PostgreSQL and SQLAlchemy

PostgreSQL is required because Redis is not a relational source of truth.

- SQLAlchemy 2.x ORM with Alembic migrations.
- Async access is optional; synchronous SQLAlchemy is an appropriate beginner-friendly start.
- Use transactions for order confirmation, stock changes, and audit records.
- Add database constraints and indexes as well as application validation.
- Run migrations as an explicit deployment step, never on every API container startup.

## Background Work

- RabbitMQ is Celery's broker for durable task delivery.
- Redis stores cache data, rate-limit counters, and optionally Celery results. It is not the primary database.
- Celery workers send notifications, process uploads, generate reports, and perform cleanup.
- Celery Beat schedules cleanup of abandoned uploads, expired tokens, and operational checks.
- Configure retries with exponential backoff and dead-letter or failure monitoring.

## File Storage

- Development: a bind-mounted directory such as `./storage/uploads`.
- Production: S3-compatible storage such as AWS S3, Cloudflare R2, or MinIO.
- Store object key, original filename, content type, size, checksum, uploader, and request association in the database.

## Docker

- Compose services: `web`, `worker`, `beat`, `postgres`, `rabbitmq`, `redis`, and `frontend`.
- Development compose mounts source code and exposes ports.
- Production images are multi-stage, non-root, pinned to known runtime versions, and contain runtime dependencies only.
- Provide `.env.example` with non-secret placeholders. Never commit `.env` files or credentials.
- Add health checks for API, database, RabbitMQ, and Redis.

## Initial Data Model

| Table | Key fields |
| --- | --- |
| `users` | id, name, email, phone, password_hash, role, is_active, email_verified_at, auth_version, created_at |
| `email_otps` | id, user_id, purpose, code_hash, expires_at, attempts, consumed_at, created_at |
| `categories` | id, name, slug, description, is_active, sort_order |
| `products` | id, category_id, name, slug, sku, description, price_paise, stock_quantity, is_active, is_featured |
| `product_images` | id, product_id, storage_key, alt_text, sort_order |
| `orders` | id, order_number, customer_id, customer_name, phone, email, status, subtotal_paise, total_paise, created_at |
| `order_items` | id, order_id, product_id, product_name, sku, unit_price_paise, quantity |
| `order_status_history` | id, order_id, old_status, new_status, changed_by, note, created_at |
| `services` | id, name, slug, flow_type, description, instructions, starting_price_paise, is_active |
| `service_requests` | id, service_id, customer_id, customer_name, phone, email, requirements, status, quoted_amount_paise, staff_notes, created_at |
| `uploads` | id, storage_key, original_filename, content_type, size_bytes, checksum, uploaded_by, service_request_id |
| `enquiries` | id, service_type, name, phone, message, consent_at, status, assigned_to, staff_notes |
| `notifications` | id, channel, recipient, template, payload_json, status, provider_message_id, error_message |
| `audit_logs` | id, actor_user_id, entity_type, entity_id, action, details (JSON string), created_at — implemented in Phase 5.5 |

Use UUID primary keys for public-facing resources. Add sequential internal numbers only where staff benefits from them.

### Data Integrity Rules

- `orders.customer_id`, `order_items.product_id`, `service_requests.customer_id`, `uploads.uploaded_by`, and `enquiries.assigned_to` are nullable where guest workflows require it.
- Preserve `product_name`, `sku`, and `unit_price_paise` on `order_items` as historical snapshots.
- Use a status-history record for every order-status transition.
- Confirming an order and reducing stock must occur in one database transaction.
- Cancelling a confirmed order restores stock in the same transaction and creates audit history.
- Add unique constraints for stable identifiers such as slugs, SKUs, and order numbers where applicable.
- Add indexes for public catalogue filtering, staff queues, status columns, and foreign-key lookups.

## API Outline

### Public API

- `GET /api/v1/products` (supports `low_stock=true`, Phase 5.5)
- `GET /api/v1/products/{slug}` — implemented as `GET /api/v1/products/slug/{slug}`
- `GET /api/v1/categories`
- `GET /api/v1/services`
- `GET /api/v1/services/{slug}`
- `POST /api/v1/orders`
- `POST /api/v1/service-requests` — implemented as `POST /api/v1/services/requests`
- `POST /api/v1/uploads` — implemented nested as `POST /api/v1/services/requests/{id}/uploads`
- `POST /api/v1/enquiries`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout` — added in Phase 5.5 (stateless JWT; client-side invalidation)
- `POST /api/v1/auth/verify-email`
- `POST /api/v1/auth/resend-verification`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/verify-reset-otp`
- `POST /api/v1/auth/reset-password`
- `POST /api/v1/auth/change-password` — authenticated; requires the current password
- `GET /api/v1/me/orders` — implemented as `GET /api/v1/orders`
- `GET /api/v1/me/service-requests` — implemented as `GET /api/v1/services/requests`

### Staff API

- `GET /api/v1/admin/dashboard`
- CRUD endpoints for products, categories, and services.
- List, detail, and update endpoints for orders, service requests, and enquiries.
- `POST /api/v1/admin/service-requests/{id}/quote`
- Inventory adjustment endpoint with a mandatory reason.
- `GET /api/v1/admin/audit-logs`
- `GET /api/v1/auth/admin/users` and `POST /api/v1/auth/admin/users` — admin-only; creation is restricted to staff/admin roles and issues an email-verification OTP.
- `PATCH /api/v1/auth/admin/users/{id}` and `DELETE /api/v1/auth/admin/users/{id}` — admin-only for staff/admin records; customers are read-only and DELETE remains a soft deactivation.

Every list endpoint uses pagination. Define `page`, `page_size`, `search`, `status`, `sort`, and `order` early. **Known debt (Phase 5.5):** staff list endpoints (`/orders/admin/all`, `/enquiries/admin/all`, `/services/requests/admin/all`, `/notifications/admin/all`) are currently unpaginated — paginate them before production.

## Security and Privacy

- Use Argon2 or bcrypt. Never store plaintext passwords.
- Prefer secure HTTP-only browser-session cookies. Configure `Secure`, `HttpOnly`, and `SameSite` in production.
- Validate every input on the server.
- Authorise every protected endpoint and uploaded-file access.
- Rate-limit login, registration, OTP, upload, and public enquiry endpoints using Redis outside tests. Email verification uses 10 requests/minute per normalized email plus a 60/minute IP ceiling; resend uses 3 requests/hour per normalized email plus a 30/hour IP ceiling.
- Require email verification for every account. Registration collects a phone number, but phone numbers are not SMS-verified in Version 1. Customer registration and admin staff/admin onboarding generate the first OTP with the pending account and verify inline; admin verification must not replace the current admin session.
- Authentication OTPs are six digits, expire after 10 minutes, allow five attempts, have a 60-second resend cooldown, and are stored only as hashes. Verification and password-reset OTPs have separate purposes.
- Password-reset OTP verification issues a 15-minute, single-use reset token; only its SHA-256 hash is stored. OTP and token consumption use row locking where required.
- Include a per-user authentication version in JWTs. Password changes and resets increment it so previously issued tokens stop working.
- Send authentication OTPs through Celery with Gmail SMTP. Never log plaintext OTPs, passwords, reset tokens, or SMTP credentials.
- Configure CORS for deployed frontend origins only.
- Set upload limits and plan file scanning before staff download when a scanner is added.
- Store secrets in environment variables or a deployment secret manager.
- Redact passwords, tokens, personal data, and file contents from logs.
- Collect only data required for the stated feature. Provide a deletion-request contact method.
- Use HTTPS in production and back up PostgreSQL and object storage before accepting real customer data.

### Upload Security

- Accept PDF, PNG, JPG, and JPEG only unless a service explicitly needs another format.
- Check filename extension, reported MIME type, detected content type, and configured size limit on the server.
- Store uploads outside the API container. In production, keep private object-storage buckets or prefixes.
- Use an authorised download endpoint or a short-lived signed URL rather than exposing object keys.
- Future malware scanning must happen before staff download; until then, communicate the operational risk clearly.

## Repository Layout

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
  docs/
  docker-compose.yml
  .env.example
  README.md
```

Avoid prematurely splitting the backend into microservices. One FastAPI application plus workers is appropriate for this project.
