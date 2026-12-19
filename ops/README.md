# Recovery and release checks

Use a trusted Linux host with MySQL 8 clients, age and Docker. Keep all credentials and backup files outside this repository. Set BACKUP_CNF to a private client option file with host, user, password, port and trusted ssl-ca. Use a read-only account and test TiDB compatibility before scheduling. Set AGE_RECIPIENT to the public key and BACKUP_DIR to a private mounted offsite directory. Run bash ops/backup.sh daily with a scheduler that alerts on failure. Store the age identity separately.

Set AGE_IDENTITY on an isolated recovery host and run bash ops/recover-test.sh with the absolute encrypted snapshot path. The checksum includes the original path. The temporary MySQL container is offline and discarded at exit. Verify the migration version and upload count against the backup source. A production restore needs a separate target and a reviewed cutover. Files stored outside the database need their own backup.

The verification workflow runs on pushes and pull requests. Require passing checks on the release branch in repository settings before relying on it as a deployment gate. After release check /api/health for app and mysql UP and verify sign-in and the inbox before sharing the URL.
