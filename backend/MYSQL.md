# MySQL setup

Run `docker compose up -d mysql` from the project root. The local backend and Workbench connect to `127.0.0.1:3307/ibnextstep`. Set MYSQL_USER and MYSQL_PASSWORD in .env to match IB_DB_USER and IB_DB_PASSWORD in the root .env. Use MYSQL_URL=jdbc:mysql://127.0.0.1:3307/ibnextstep?connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true for local development.

Run `run-backend.cmd` from the backend folder. The launcher reads project settings without changing saved Windows variables. Direct Maven commands allow environment overrides. Flyway creates the tables and Hibernate validates them. To create the first administrator on an empty database, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (minimum 12 characters) for the first launch only. Set BREVO_SMTP_LOGIN, BREVO_SMTP_KEY and BREVO_FROM_EMAIL in .env for login codes. Optional integrations use GEMINI_API_KEY, VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY. Keep .env private.

For integration tests point MYSQL_URL to a separate empty database called ib_test and run `mvn test`. Leave bootstrap credentials unset during tests.

## Readiness and recruitment

All paths below start with `/api/readiness`. Use the existing login token except for public certificate lookup. Times use ISO 8601 UTC.

| Method and path | Who | Purpose |
| --- | --- | --- |
| PUT /students/{id}/admission | Admin | Set admittedAt |
| GET /students/{id}/timeline | Admin or student owner | View milestones in chronological order |
| POST /english | Assigned trainer or admin | Submit studentId, batchId, feedback and scores from 1 to 5 for fluency, grammar, listening and pronunciation |
| GET /students/{id}/english?batchId=? | Assigned trainer, admin or student owner | Review score history |
| GET /batches | Admin | Compare latest evaluation snapshots across current rosters |
| POST /certificates | Admin | Send studentId, batchId and completionConfirmed=true after confirming completion |
| POST /certificates/{code}/revoke | Admin | Revoke a certificate |
| GET /verify/{code} | Public | Check recipient, program, date and current status |
| PUT /applications/{id}/outcome | HR or admin | Supply offeredAt, then include joinedAt once confirmed |
| GET /placements | HR or admin | Compare offers, confirmed starts and distinct student counts |
| POST /placements/{id}/practice-plan | Student | Get eligibility gaps and a practice plan for a published drive |
| POST /placements/recruitment-insights | HR or admin | Get suggestions based on total offers and confirmed starts |

Set GEMINI_API_KEY to enable generated guidance. The two advisory endpoints only pass criterion labels or aggregate counts to Gemini. They return source RULES when using local guidance and GEMINI for generated guidance. Eligibility comes from the placement service. Advice never changes a student's application or selection status.

If you set environment variables in Windows while the IDE was running, restart the IDE before launching the application from it.

## Brevo email

Fill the following entries in the Git-ignored .env file using KEY=value without quotes. Run the backend from the backend directory and restart it after editing. You can also use Windows environment variables, which take priority.

| Setting | Value |
| --- | --- |
| BREVO_SMTP_LOGIN | Login shown on Brevo's SMTP page |
| BREVO_SMTP_KEY | Brevo SMTP key, separate from the API key |
| BREVO_FROM_EMAIL | Single verified sender email address |

The backend uses smtp-relay.brevo.com on port 587 and requires STARTTLS. Login and password reset return HTTP 503 if SMTP delivery fails. Account creation and CSV import roll back the affected account when its credentials cannot be delivered. General notifications are best effort. The automated tests use a simulated email sender and code execution engine. They never send external emails.

See [Brevo SMTP configuration](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP).
