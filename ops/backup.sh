#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${BACKUP_CNF:?Path to a private MySQL read-only client config with TLS verification}"
: "${AGE_RECIPIENT:?Public age recipient required}"
: "${BACKUP_DIR:?Private encrypted backup destination required}"
dest="$BACKUP_DIR/ibnextstep-$(date -u +%Y%m%dT%H%M%SZ).sql.gz.age"
tmp=$(mktemp "$BACKUP_DIR/.snapshot.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
mysqldump --defaults-extra-file="$BACKUP_CNF" --ssl-mode=VERIFY_IDENTITY --single-transaction --quick --hex-blob --no-tablespaces --set-gtid-purged=OFF --skip-add-drop-table ibnextstep | gzip | age -r "$AGE_RECIPIENT" >"$tmp"
mv -n -- "$tmp" "$dest"
sha256sum "$dest" > "$dest.sha256"
