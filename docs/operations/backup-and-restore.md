# Backup and Restore

Implements the Phase 6 requirement: back up PostgreSQL daily and verify
restores regularly.

## Backups

`scripts/backup_db.sh` creates a timestamped `pg_dump -Fc` dump by executing
into the running postgres container:

```bash
# From the repository root on the VPS
./scripts/backup_db.sh            # writes to ./backups
./scripts/backup_db.sh /mnt/backups/deepak-stores
```

- Retention: dumps older than `BACKUP_RETENTION_DAYS` (default 14) are deleted.
- Schedule daily with cron, e.g.:

  ```cron
  30 2 * * * cd /srv/deepak-stores && ./scripts/backup_db.sh >> /var/log/deepak-stores-backup.log 2>&1
  ```

- Copy dumps to an off-VPS location (object storage or a second machine).
  Local dumps alone do not survive losing the VPS.

## Restore drill (run regularly; record the result)

The quality-and-operations document requires practising a restore and
recording date, duration, and result. Restore into a throwaway database so
production data is never at risk:

```bash
./scripts/restore_db.sh backups/deepak_stores-<timestamp>.dump deepak_stores_restore_test --yes

# Query known data to prove the backup contains it:
docker exec deepak-stores-postgres psql -U postgres -d deepak_stores_restore_test \
    -c "SELECT order_number, status, created_at FROM orders ORDER BY id DESC LIMIT 5;"

# Clean up:
docker exec deepak-stores-postgres psql -U postgres -d postgres \
    -c "DROP DATABASE deepak_stores_restore_test;"
```

Record the drill (date, duration, order found or not) in an operations log or
issue after every run.

## Emergency restore over production

```bash
./scripts/restore_db.sh backups/deepak_stores-<timestamp>.dump
# You must type the database name to confirm; all current data is dropped.
```

Then redeploy the known-good release if the emergency was caused by a bad
deployment (see [deployment.md](deployment.md) §4).

## Uploads

Until object storage (S3/R2/MinIO) is adopted, uploads live in the Docker
volume `storage_data` (production) or `./backend/uploads` (development).
Include them in backups:

```bash
docker cp deepak-stores-web:/storage ./backups/storage-$(date +%Y%m%d)
```
