# Monitoring Guide

Implements the Phase 6 monitoring requirement from
[quality-and-operations.md](../quality-and-operations.md). Error tracking
(e.g. Sentry) is intentionally deferred until after the first deployment;
structured logs plus these checks are the baseline.

## What to monitor

| Signal | How to check | Alert-worthy threshold |
| --- | --- | --- |
| API availability | `GET /health` (via the proxy: `https://<domain>/health`) | Any failure, 2 consecutive checks |
| API errors / latency | Structured JSON logs (`docker compose logs web`) — request ID bound on every request | Repeated 5xx; p95 latency > 2s |
| Queue depth | RabbitMQ management UI is not public in prod; use `docker exec deepak-stores-rabbitmq rabbitmqctl list_queues` | Depth growing for > 15 min |
| Task failures | `docker compose logs worker` — task retries/failures are logged | Repeated failures of the same task |
| Database storage | `df -h` on the VPS; `docker exec deepak-stores-postgres psql -U postgres -c 'SELECT pg_database_size(current_database());'` | Disk > 75% used |
| Low stock | Staff dashboard (`GET /api/v1/admin/dashboard`, low-stock product filter) | Handled in-app by staff |

## Uptime checks

Point a free uptime checker (UptimeRobot, Healthchecks.io, Better Stack) at
`https://<domain>/health` every 5 minutes, alerting to an email/channel that
is actually checked. This satisfies "alert on API health failures".

## Log tracing exercise

The quality doc requires tracing one order from creation to notification.
With structured logs:

```bash
# 1. Place an order via the site.
# 2. Find the request ID from the response header X-Request-ID or web logs:
docker compose logs web | grep api_service_request_started
# 3. Follow the order through the worker:
docker compose logs worker | grep <order_id>
```

Verify exactly one confirmation notification record exists for the order
(notifications table / staff notifications list).

## Queue failure exercise

```bash
# Stop the broker, submit an order, restart the broker:
docker stop deepak-stores-rabbitmq
# submit an order through the site
docker start deepak-stores-rabbitmq
```

The database order must remain intact; once the broker is back, re-run the
notification task or resend from staff UI if available.
