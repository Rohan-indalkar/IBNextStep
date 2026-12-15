# IBNextStep with Docker

Run commands from the directory containing compose.yaml. Use Linux containers and Docker Compose v2 or newer. Windows users can run start-project.cmd with a recent Docker Desktop CLI. It starts Desktop if needed and brings up the main stack. On a Linux server enable the Docker daemon at boot.

## First start

Copy .env.example to .env if missing. Keep it private. Set IB_DB_USER to a non-root account, IB_DB_PASSWORD to a new random password and APP_JWT_SECRET to at least 64 random bytes encoded as hex. Set BOOTSTRAP_ADMIN_EMAIL to a mailbox you control and BOOTSTRAP_ADMIN_PASSWORD to a unique password of 12+ characters before first login. Configure Brevo for OTP delivery, Gemini and VAPID for AI and push. Authorize the server outbound IP in Brevo as needed.

    docker compose up -d --build --wait
    docker compose ps
    docker compose logs --tail 60 backend

Open http://localhost:8088 or use WEB_PORT. Change the first admin password and clear the bootstrap settings after initialization. Recreate the backend after editing .env with docker compose up -d. MySQL initialization variables only take effect on a new database.

    docker compose down

This keeps the named volumes. Avoid down -v. Back up the MySQL database and /app/uploads before moving machines. Restore them together to reproduce existing accounts and files. The local backend/.env, backend/uploads and development database are separate.

## Coding assessments

For deployment configure PISTON_BASE_URL in .env to the private /api/v2 endpoint on a dedicated isolated runner with Java and Python. Restrict access to the backend. The main stack works without a runner except for code execution. Never expose Piston publicly.

For trusted development only, the optional overlay starts a privileged container. Use a disposable VM for untrusted code. First start requires network access for the runtime packages.

    docker compose -f compose.yaml -f compose.piston.yaml up -d --build
    docker compose -f compose.yaml -f compose.piston.yaml logs -f runtimes
    docker compose -f compose.yaml -f compose.piston.yaml down

Wait for both ready messages before running assessments. The runtime installer exits after setup.

## Hosting

For the free demo use [HOSTING.md](HOSTING.md).

For a server you operate, point a DNS record to the server, allow inbound TCP 80 and 443, set DOMAIN to the hostname without a scheme, and set PISTON_BASE_URL to an isolated runner. Use a recent Docker Compose version that supports !reset. Run the following from the project root.

    docker compose -f compose.yaml -f compose.production.yaml up -d --build --wait

Caddy provisions HTTPS and proxies to Nginx. The override removes the direct database and web port bindings. Back up the database, certificates and uploads. Verify the public health endpoint, login, file access and WebSocket connection after deployment.
