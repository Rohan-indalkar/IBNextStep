Clone both branches into sibling folders before running Compose.

    git clone --branch backend --single-branch https://github.com/Rohan-indalkar/IBNextStep.git backend
    git clone --branch frontend --single-branch https://github.com/Rohan-indalkar/IBNextStep.git frontend
    cd backend

# IBNextStep with Docker

Run commands from the directory containing compose.yaml. Use Linux containers and Docker Compose v2 or newer. Windows users can run start-project.cmd with a recent Docker Desktop CLI. It starts Desktop if needed and brings up the main stack. On a Linux server enable the Docker daemon at boot.

## First start

Copy .env.example to .env if missing. Keep it private. Set IB_DB_USER to a non-root account, IB_DB_PASSWORD to a new random password and APP_JWT_SECRET to at least 64 random bytes encoded as hex. Set BOOTSTRAP_ADMIN_EMAIL to a mailbox you control and BOOTSTRAP_ADMIN_PASSWORD to a unique password of 12+ characters before first login. Configure Brevo for OTP delivery, Gemini and VAPID for AI and push. Authorize the server outbound IP in Brevo as needed.

    docker compose up -d --build --wait
    docker compose ps
    docker compose logs --tail 60 backend

Open http://localhost:8088 or use WEB_PORT. Change the first admin password and clear the bootstrap settings after initialization. Recreate the backend after editing .env with docker compose up -d. MySQL initialization variables only take effect on a new database.

    docker compose down

This keeps the named volumes. Avoid down -v. Back up the MySQL database and /app/uploads before moving machines. Restore them together to reproduce existing accounts and files. The local uploads and development database are separate.

## Coding assessments

For deployment configure PISTON_BASE_URL in .env to the private /api/v2 endpoint on a dedicated isolated runner with Java and Python. Restrict access to the backend. The main stack works without a runner except for code execution. Never expose Piston publicly.

For trusted development only, the optional overlay starts a privileged container. Use a disposable VM for untrusted code. First start requires network access for the runtime packages.

    docker compose -f compose.yaml -f compose.piston.yaml up -d --build
    docker compose -f compose.yaml -f compose.piston.yaml logs -f runtimes
    docker compose -f compose.yaml -f compose.piston.yaml down

Wait for both ready messages before running assessments. The runtime installer exits after setup.

## Hosting

Place an HTTPS reverse proxy on the host in front of 127.0.0.1:8088. Forward the original Host and WebSocket upgrades, and configure upload limits and timeouts. HTTPS is needed for remote push notifications. Restrict allowed origins in Spring security and WebSocket configuration before public access. Test login, uploads, OTP, push and coding on the target host. Docker restarts services unless manually stopped.
