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

## 16. Testing Strategy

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

## 17. Deployment and Operations

- Environments: local, staging, production.
- Use staging for migrations and realistic manual testing before production deployment.
- Deploy database migrations once per release, then deploy API and workers.
- Monitor API error rate, latency, queue depth, task failures, database connection use, disk/object storage use, and low stock.
- Back up PostgreSQL daily and verify restores regularly.
- Keep product images and uploads in versioned object storage with a documented retention policy.
- Document who can access production and how access is revoked when staff leave.

## 18. Future Enhancements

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

## 19. Definition of Done for Version 1

Version 1 is complete when:

- The live site clearly presents every listed shop service.
- Customers can browse real products and submit pickup orders.
- Customers can submit printing, binding, photocopying, and T-shirt requests with controlled file uploads.
- Customers can submit minimal-data enquiries for recharge, bank assistance, and insurance assistance.
- Staff can securely manage products, stock, orders, requests, quotes, and enquiries.
- The application is responsive, accessible at a basic standard, tested, containerised, backed up, monitored, and deployed over HTTPS.
- No sensitive banking, insurance, or identity data is collected by the site.
