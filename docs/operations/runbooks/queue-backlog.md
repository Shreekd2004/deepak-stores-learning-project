# Runbook: Queue Backlog

**Symptom:** order/service-request confirmation notifications are delayed;
RabbitMQ queue depth keeps growing.

1. Inspect queues: `docker exec deepak-stores-rabbitmq rabbitmqctl list_queues name messages consumers`.
2. Check the worker: `docker compose logs worker` for crash loops or a
   task that repeatedly raises.
3. If the worker is down: `docker compose up -d worker`.
4. If a specific task fails repeatedly:
   - Read the exception in the worker logs.
   - Fix the root cause (often SMTP/notification configuration or a bad
     upload file), redeploy the worker image.
   - Durable queues retain queued tasks; they will be processed once the
     worker is healthy. Do not purge the queue unless you accept losing
     those notifications.
5. After draining, verify pending notifications resolved: check the
   notifications table for rows stuck in a failed/pending status and resend
   as appropriate.
