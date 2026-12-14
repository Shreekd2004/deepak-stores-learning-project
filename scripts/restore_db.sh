#!/usr/bin/env bash
# Restore a PostgreSQL dump created by scripts/backup_db.sh.
#
# Usage:
#   ./scripts/restore_db.sh <dump-file> [target-db]
#
# Defaults to restoring over the main database (deepak_stores). To verify a
# backup safely — the required restore drill — pass a different target:
#   ./scripts/restore_db.sh backups/deepak_stores-20261004-023000.dump deepak_stores_restore_test
#
# WARNING: restoring over the main database DROPS all existing data in it.
# The script asks for explicit confirmation unless --yes is passed.
set -euo pipefail

DUMP_FILE="${1:?Usage: restore_db.sh <dump-file> [target-db] [--yes]}"
TARGET_DB="${2:-${POSTGRES_DB:-deepak_stores}}"
CONFIRM="${3:-}"
CONTAINER="${POSTGRES_CONTAINER:-deepak-stores-postgres}"
DB_USER="${POSTGRES_USER:-postgres}"

if [ ! -s "$DUMP_FILE" ]; then
    echo "[restore] ERROR: dump file not found or empty: $DUMP_FILE" >&2
    exit 1
fi

echo "[restore] Dump:   $DUMP_FILE"
echo "[restore] Target: $TARGET_DB ($CONTAINER)"

if [ "$CONFIRM" != "--yes" ]; then
    read -r -p "This will DROP ALL DATA in database '$TARGET_DB'. Type the database name to confirm: " ANSWER
    if [ "$ANSWER" != "$TARGET_DB" ]; then
        echo "[restore] Aborted."
        exit 1
    fi
fi

CONTAINER_DUMP="/tmp/restore-$RANDOM.dump"
docker cp "$DUMP_FILE" "$CONTAINER:$CONTAINER_DUMP"

echo "[restore] Recreating database $TARGET_DB"
docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $TARGET_DB;"
docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -c "CREATE DATABASE $TARGET_DB;"

echo "[restore] Restoring dump"
docker exec "$CONTAINER" pg_restore -U "$DB_USER" -d "$TARGET_DB" --clean --if-exists "$CONTAINER_DUMP"
docker exec "$CONTAINER" rm -f "$CONTAINER_DUMP"

echo "[restore] Done. Verify the data, e.g.:"
echo "  docker exec $CONTAINER psql -U $DB_USER -d $TARGET_DB -c 'SELECT count(*) FROM orders;'"
