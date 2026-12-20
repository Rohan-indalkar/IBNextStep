# IBNextStep

AI Powered Institute Readiness and Placement Platform for students, trainers, placement teams and administrators. Students can practice coding, get feedback on a resume and track job applications in one workspace.

![IBNextStep landing page](docs/home.png)

## What each role can do

| Role | Workflows |
| --- | --- |
| Student | Practice quizzes, run Java and Python, upload a resume, check readiness and apply for placements |
| Trainer | Manage batches, attendance, materials, assignments, assessments and interviews |
| HR | Coordinate recruitment, track applicants and review placement outcomes |
| Administrator | Manage accounts and courses, configure evaluations and view reports |

## Student AI mentor

Students can open the sparkle button on their dashboard to ask questions. Each chat
keeps the most recent six exchanges in model context. The history viewer shows the
latest 100 exchanges per conversation. Delete a conversation to remove its stored
messages. The Stop button stops receiving output. Already submitted requests may
still consume provider quota.

Personalization is off by default. Turn on **Use my records** before starting a chat
to allow Gemini to request summaries of attendance, assignments, quizzes, trainer
evaluations, resume feedback and placement eligibility. Review applicable data
sharing rules before enabling real students to use this feature. Voice input depends
on browser support and may use the browser's speech provider.

The backend uses the existing Gemini configuration and Flyway V5. It limits each
student to one generation at a time and eight requests per minute per server
instance. Chat and history pause during active quiz and coding attempts.
Run MentorTest with the isolated ib_test MySQL configuration. MentorLiveTest
requires MENTOR_LIVE=true and GEMINI_API_KEY and uses synthetic records.

## End-to-end testing

Use the [local full-stack test guide](docs/e2e.md) to check all four roles against a disposable database, including mail, file storage and coding assessments.

## Hosting

For a personal demo, follow the [Render, Vercel and TiDB Cloud guide](HOSTING.md). Review the free storage and code execution limits before using real data.

## Run locally

Install Docker with Compose v2 and start the engine. Clone the default branch.

```sh
git clone https://github.com/Rohan-indalkar/IBNextStep.git
cd IBNextStep
cp .env.example .env
```

On Windows use `Copy-Item .env.example .env` in PowerShell. Edit the root `.env` before starting.

1. Choose a unique database password and a random JWT secret. Generate each separately with `openssl rand -hex 64`.
2. Set the bootstrap admin email and a unique password of at least 12 characters. A fresh database has no existing accounts.
3. Configure Brevo SMTP and a verified sender for OTP. Add Gemini for AI feedback and VAPID keys for web push. Rebuild the frontend when the public push key changes.
4. Configure the private code runner as described in [Piston setup](backend/PISTON.md). The default stack runs without a runner, but coding submissions need it.

```sh
docker compose up -d --build --wait
docker compose ps
curl http://localhost:8088/api/health
```

Open [IBNextStep](http://localhost:8088). Sign in as the bootstrap administrator, change the password and clear the bootstrap values in `.env`. Recreate the backend to apply the change. Use `docker compose down` to stop the stack and retain the volumes.

## Architecture

```mermaid
flowchart LR
    Browser --> Gateway[Caddy in production]
    Gateway --> Web[React and Nginx]
    Web -->|API and WebSocket| API[Spring Boot / Java 21]
    API --> DB[(MySQL 8.4)]
    API --> Files[(Upload volume)]
    API --> Runner[Isolated Piston runner]
    API --> Brevo
    API --> Gemini
    API --> Push[Web push]
```

<img src="docs/login.png" width="285" alt="Mobile sign-in page">

## Development and deployment

- [Deployment and backups](DEPLOY.md) covers the local stack and HTTPS hosting.
- [API catalog](frontend/docs/ENDPOINTS.md) maps backend operations to the UI.
- [MySQL setup](backend/MYSQL.md) covers local Maven settings. Flyway applies schema migrations from `backend/src/main/resources/db/migration`.
- Use `npm ci`, `npm run lint` and `npm run build` inside `frontend` to check the UI.
- [Live assessment tests](backend/PISTON.md) exercise code execution. Keep test data separate from production.

Never commit credentials, database dumps, uploaded files or session tokens. Back up the database and upload volume together before migrating servers.
