#!/usr/bin/env bash
set -euo pipefail
: "${AGE_IDENTITY:?Path to offline identity required}"
: "${1:?Encrypted snapshot required}"
sha256sum -c "$1.sha256"
id=$(docker run --network none --rm -d -e MYSQL_ALLOW_EMPTY_PASSWORD=yes -e MYSQL_DATABASE=restore_test mysql:8.4)
trap 'docker stop "$id" >/dev/null' EXIT
for i in {1..60}; do
  if docker exec "$id" mysqladmin --protocol=tcp ping --silent; then break; fi
  sleep 2
done
age -d -i "$AGE_IDENTITY" "$1" | gzip -dc | docker exec -i "$id" mysql restore_test
docker exec "$id" mysql restore_test -e 'SELECT version,success FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1; SELECT COUNT(*) FROM upload_chunks;'
