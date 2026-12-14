# Runbook: Database Outage

**Symptom:** API returns 500 on all database-backed endpoints; web/worker
logs show connection errors.

1. Check the container: `docker compose ps postgres`,
   `docker compose logs postgres`.
2. Common causes:
   - **Disk full:** free space, then `docker compose restart postgres`.
   - **Crash/corruption:** `docker compose restart postgres` and watch logs;
     PostgreSQL usually recovers via WAL replay.
3. Verify health: `docker exec deepak-stores-postgres pg_isready -U postgres`,
   then run a read query: `psql ... -c 'SELECT count(*) FROM products;'`.
4. If data is corrupted beyond automatic recovery: restore the latest backup
   per [backup-and-restore.md](../backup-and-restore.md) (emergency restore)
   and report any data-loss window to staff.
5. Confirm the API and worker reconnect (watch their logs) and that
   `/health` passes.
