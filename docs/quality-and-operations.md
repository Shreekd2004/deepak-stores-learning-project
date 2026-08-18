# Quality and Operations

## Testing Strategy

- Backend unit tests: validation, pricing, status transitions, permissions, and task idempotency.
- Backend integration tests: API endpoints against temporary PostgreSQL and RabbitMQ or Redis where relevant.
- Frontend component tests: product cards, filters, checkout form, service forms, and error states.
- End-to-end tests: browse, order, staff confirmation, service request, quote, and enquiry workflows.
- Migration tests: apply all Alembic migrations to a clean database.
- Manual tests: iPhone-sized viewport, slow network, keyboard-only navigation, screen-reader smoke test, and staff workflow.

### Minimum Acceptance Rules

- A customer cannot order more stock than is available.
- A public user cannot read another customer's order, request, or upload.
- A non-staff user cannot access staff APIs.
- A successful order or request creates no more than one confirmation notification after retries.
- Every staff status or stock change has an audit record.

### Required Failure Cases

Test more than successful submissions:

- An order with a zero, negative, or excessive quantity is rejected.
- A customer cannot retrieve another customer's order, service request, or upload by guessing an ID.
- A request with an unsupported file type, mismatched MIME type, or oversized file is rejected server-side.
- A non-staff session receives `403 Forbidden` from staff APIs.
- Retrying a failed notification does not send a second customer confirmation.
- A confirmed cancellation restores stock exactly once.
- A fresh database can apply every Alembic migration successfully.

## Deployment and Operations

- Maintain local, staging, and production environments.
- Use staging for migrations and realistic manual testing before production deployment.
- Deploy database migrations once per release, then deploy API and workers.
- Monitor API error rate, latency, queue depth, task failures, database connections, storage use, and low stock.
- Back up PostgreSQL daily and verify restores regularly.
- Keep product images and uploads in versioned object storage with a documented retention policy.
- Document production access and revocation when staff leave.

### Release Checklist

1. Confirm CI, tests, and image builds pass for the release commit.
2. Back up the production database and confirm a prior restore procedure exists.
3. Run migrations once as a release job.
4. Deploy API, worker, Beat, and frontend images with a recorded image tag.
5. Verify API health, public catalogue, order creation, worker execution, and staff login.
6. Record deployment time, migration revision, verifier, and rollback image tag.

### Monitoring and Incident Exercises

- Emit structured API and worker logs with timestamps, severity, request or task IDs, and exception details.
- Monitor API availability, error count, response latency, worker failures, queue depth, database storage, and low stock.
- Alert on API health failures and repeated background-task failures to a channel someone checks.
- Add error tracking after the first deployment and scrub personal data from events.
- Follow one order from API creation through notification completion in logs.
- Restore a backup into a temporary database, query a known order, and record the date, duration, and result.
- Stop RabbitMQ locally, submit an order, restore RabbitMQ, and verify the database order remains intact.
- Practise rolling back a harmless broken staging health check to a known-good image.
- Maintain short runbooks for site outage, database outage, queue backlog, notification failure, and accidental secret exposure.

## Future Enhancements

- UPI or payment gateway after legal, accounting, and refund flows are understood.
- WhatsApp or SMS notifications.
- Customer quote approval and deposit collection.
- Delivery zones and delivery charges.
- Barcode-based inventory updates.
- CSV product import and export.
- Offers, coupons, and seasonal catalogues.
- Multi-language support for languages spoken by local customers.
- Privacy-respecting analytics dashboard.
- PWA installability and offline catalogue access.

## Definition of Done for Version 1

Version 1 is complete when:

- The live site clearly presents every listed shop service.
- Customers can browse real products and submit pickup orders.
- Customers can submit printing, binding, photocopying, and T-shirt requests with controlled file uploads.
- Customers can submit minimal-data enquiries for recharge, bank assistance, and insurance assistance.
- Staff can securely manage products, stock, orders, requests, quotes, and enquiries.
- The application is responsive, basically accessible, tested, containerised, backed up, monitored, and deployed over HTTPS.
- The site collects no sensitive banking, insurance, or identity data.
