# Product Specification

## Purpose

Build a polished website for a local multi-service shop. The site helps customers discover services, browse products, place orders or enquiries, and contact the shop. It is also a learning project built with professional engineering practices.

The first version must be useful to a real shop without attempting to automate work that needs staff review.

## Business Areas

The shop offers printing, T-shirt customisation, binding, stationery, books, snacks, photocopying, sports goods, mobile recharge, bank account opening assistance, and life insurance policy assistance.

## Product Direction

The site is a hybrid of an online catalogue, ordering system, and lead-generation site.

### Commerce Products

These have a price, stock, cart, and order flow:

- Stationery
- Books
- Snacks
- Sports goods
- Standard printing or binding packages when the price is fixed

### Quote-Based Services

Custom printing, T-shirt customisation, binding, and photocopying require files or staff confirmation before final payment. The customer submits requirements and optional files. Staff review the request, set a price, and contact the customer. A later version can add quote approval and online payment.

### Enquiry-Only Services

Mobile recharge, bank account opening assistance, and life insurance policy assistance must not collect sensitive identity, banking, or policy information in Version 1. Collect only name, phone number, preferred contact time, and a short message. State clearly that bank and insurance applications are completed through the relevant authorised provider or in person.

## Goals

- Make the shop trustworthy and easy to use on mobile and desktop.
- Let customers find products and services quickly.
- Let staff manage catalogue items, orders, and enquiries without database access.
- Capture orders and leads reliably.
- Provide a foundation for future payments, delivery, WhatsApp notifications, and analytics.
- Teach full-stack development, background jobs, containerisation, tests, and deployment.

## Non-Goals for Version 1

- Online payments.
- Home delivery or real-time delivery tracking.
- Automatic document printing or design editing.
- Storing Aadhaar, PAN, bank account, insurance, card, or recharge credentials.
- A multi-vendor marketplace.
- Native mobile applications.

## Users and Roles

### Visitor

- Browse public pages, products, categories, and services.
- Search the catalogue.
- Add items to a browser-local cart.
- Submit a service enquiry without an account (orders require sign-in for now; see Orders).

### Customer

- Create an account with full name, email, phone number, and password.
- Verify the account email with a one-time code before signing in.
- Reset a forgotten password with an emailed one-time code, or change the password after signing in by confirming the current password.
- Manage profile and saved contact details.
- See orders, service requests, quotes, and statuses.
- Download only their own uploaded files where appropriate.

### Staff

- View and update orders and enquiries.
- Create quotes for service requests.
- Update stock and fulfilment status.
- Add internal notes that customers cannot see.

### Admin

- Has all staff access.
- Manages products, categories, pricing, services, shop settings, and staff accounts.
- Creates and edits staff or admin accounts only, with email OTP verification during new-account onboarding.
- Can search and view customer accounts, but customer accounts are self-registered and completely read-only in admin user management.
- Views the operational dashboard and audit history.

Use role-based access control. Never rely on a hidden frontend button for authorisation.

## Customer Experience

### Public Pages

- Home: shop introduction, featured categories, popular services, trust points, hours, location, and contact calls to action.
- Shop: searchable product grid with category, price, and availability filters.
- Product detail: images, description, price, stock state, quantity control, and related products.
- Services: cards for all eleven services with buy, quote-request, or enquiry flows.
- Service detail: requirements, estimated turnaround, starting price when known, accepted file types, and a form.
- Cart and checkout: item list, pickup details, contact details, and confirmation.
- About/contact: address, map link, phone, opening hours, and contact form.
- Legal pages: privacy notice, terms, cancellation or return policy, and file-upload policy.

### Buy a Catalogue Item

1. Customer browses or searches products and adds them to the cart.
2. Customer checks out as a signed-in customer, selects shop pickup, and submits contact details. (Guest checkout is deferred; see Orders below.)
3. Backend creates an order with status `pending_confirmation`.
4. Staff changes the order to `confirmed` or `cancelled` after checking availability.
5. Customer receives status updates, then collects and pays at the shop.

### Request a Custom Service

1. Customer selects printing, binding, photocopying, or T-shirt customisation and supplies requirements.
2. Customer optionally uploads artwork or documents.
3. Backend creates a service request with status `submitted`.
4. Staff reviews it, creates a quote, and updates status to `in_progress`, `ready_for_pickup`, or `completed`.

### Submit a Regulated-Service Enquiry

1. Customer chooses recharge, bank assistance, or insurance assistance.
2. Customer supplies minimal contact details and consent to be contacted.
3. Backend creates an enquiry with status `new`.
4. Staff contacts the customer and records the outcome.

## Functional Requirements

### Catalogue

- Categories: stationery, books, snacks, sports, and optionally fixed-price services.
- Products include name, slug, descriptions, SKU, category, price in paise, images, stock quantity, active state, and featured state.
- Support search by name, SKU, and category. Hide inactive products publicly.
- Prevent checkout quantities greater than available stock.
- Store money as integers in the smallest currency unit. Never use floating-point prices.

### Orders

- ~~Support guest checkout with name, phone, and optional email.~~ **Deferred (documented deviation, Phase 5.5, 2026-09):** checkout requires a registered account; guest checkout is postponed until post-launch based on real demand.
- Store product name and price snapshots on order items so catalogue changes do not alter history.
- Statuses: `pending_confirmation`, `confirmed`, `ready_for_pickup`, `completed`, and `cancelled`.
- Keep timestamped status history.
- Decrease stock only when an order is confirmed. Restore it when a confirmed order is cancelled.
- Generate human-friendly order numbers, for example `DS-20260818-0042`.

### Service Requests and Uploads

- Services include name, description, flow type, starting price, active state, and instructions.
- Requests include contact details, service, requirements, quantity, status, staff notes, quoted amount, and desired completion time.
- T-shirt requests capture shirt colour, size, quantity, print placement, and artwork.
- Printing captures document type, paper size, colour mode, sides, copies, finishing, and file.
- Binding captures binding type, page count, copies, cover preference, and file.
- Photocopying captures paper size, colour mode, sides, copies, and whether originals will be brought to the shop.
- Allow expected file types only: PDF, PNG, JPG, and JPEG. Validate extension, MIME type, and maximum size on the server.
- Use object storage outside the application container in production and a mounted local upload volume in development.
- Do not expose upload paths directly. Use an authorised download endpoint or time-limited storage URL.

#### Per-Service Request Fields

| Service | Required or relevant fields |
| --- | --- |
| T-shirt customisation | Shirt colour, size, quantity, print placement, and artwork upload |
| Printing | Document type, paper size, colour or black-and-white, single or double-sided, copies, finishing, and file upload |
| Binding | Binding type, page count, copies, cover preference, and file upload |
| Photocopying | Paper size, colour or black-and-white, sides, copies, and whether originals will be brought to the shop |

The backend must validate requirements by service type. Client-side validation improves feedback but is never the authority.

### Enquiries

- Enquiries include service type, name, phone, message, preferred contact time, consent timestamp, status, assigned staff member, and internal notes.
- Statuses: `new`, `contacted`, `resolved`, and `closed`.
- Display a disclaimer for bank and insurance assistance.

### Back Office

- Secure staff login.
- Dashboard for new orders, pending service requests, low-stock products, and new enquiries.
- CRUD screens for categories, products, services, and shop settings.
- Filterable, searchable, paginated tables and status updates for orders, requests, and enquiries.
- Audit logs for status changes, stock edits, quote edits, and catalogue changes.

### Notifications

- Send confirmation notifications asynchronously after an order, request, or enquiry is created.
- Version 1 can use email, behind an interface that supports later WhatsApp or SMS providers.
- Record delivery attempts, provider responses, and failure reasons.
- Jobs must be idempotent so retries do not send duplicate messages.

## Data and Privacy Boundaries

The site is not a system for collecting sensitive financial or identity data. Do not request or store Aadhaar, PAN, bank account numbers, card data, insurance policy details, recharge credentials, or document contents that are not needed for the requested shop service.

For regulated-service enquiries, record the minimum contact information and consent needed for staff follow-up. A visible disclaimer must explain that the shop only provides assistance and that applications are completed through an authorised provider or in person.

For uploaded documents, retain the file only for as long as the service request requires it. Staff access must be authorised, logged where appropriate, and never exposed through a public storage path.

## Design Requirements

- Mobile-first responsive design.
- Clean, warm, trustworthy visual system using real shop branding and photos when available.
- Prominent phone, WhatsApp, directions, and opening-hours access.
- Fast pages, legible typography, large tap targets, and simple forms.
- Accessible keyboard navigation, visible focus, labels, semantic HTML, contrast-aware colours, and useful errors.
- Do not claim capabilities such as instant delivery or secure payments before they exist.
