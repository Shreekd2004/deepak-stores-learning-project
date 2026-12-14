#!/usr/bin/env bash
# Back up the PostgreSQL database to a timestamped, compressed dump file.
#
# Usage:
#   ./scripts/backup_db.sh [backup-dir]
#
# Defaults to ./backups. Run from the repository root on the VPS. Docker
# Compose must be running (the script execs into the postgres container).
#
# Retention: dumps older than BACKUP_RETENTION_DAYS (default 14) are deleted.
#
# Suggested cron entry (daily at 02:30):
#   30 2 * * * cd /srv/deepak-stores && ./scripts/backup_db.sh >> /var/log/deepak-stores-backup.log 2>&1
set -euo pipefail

BACKUP_DIR="${1:-backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
CONTAINER="${POSTGRES_CONTAINER:-deepak-stores-postgres}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-deepak_stores}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="$BACKUP_DIR/${DB_NAME}-${TIMESTAMP}.dump"

echo "[backup] Creating $OUT_FILE"
docker exec "$CONTAINER" pg_dump -U "$DB_USER" -Fc "$DB_NAME" > "$OUT_FILE"

if [ ! -s "$OUT_FILE" ]; then
    echo "[backup] ERROR: dump file is empty" >&2
    rm -f "$OUT_FILE"
    exit 1
fi

echo "[backup] Deleting dumps older than $RETENTION_DAYS days in $BACKUP_DIR"
find "$BACKUP_DIR" -name "${DB_NAME}-*.dump" -mtime +"$RETENTION_DAYS" -delete

echo "[backup] Done: $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
