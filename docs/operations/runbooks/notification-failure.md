# Runbook: Notification Failure

**Symptom:** customers report missing order/request confirmations; the
notifications table or staff list shows failed entries.

1. Find failures in the staff notifications list or:
   `docker exec deepak-stores-postgres psql -U postgres -d deepak_stores -c "SELECT id, channel, recipient, status, error_message FROM notifications WHERE status = 'failed' ORDER BY id DESC LIMIT 20;"`
2. Read `error_message` — most failures are configuration (bad recipient,
   provider credentials) or transient network errors.
3. Check worker logs for the related task: `docker compose logs worker`.
4. Fix the cause (env vars, credentials, recipient data) and retry the task.
   Task retries are idempotent: a notification already recorded as sent must
   not be sent twice — verify only one confirmation exists per order/request
   before resending.
5. Chronic failures that block other tasks: see the queue-backlog runbook.
