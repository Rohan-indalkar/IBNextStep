# Free demo deployment

Use a new test database and synthetic data. Do not upload real student files to a demo. The free Render filesystem loses files on restarts and redeploys. The backend currently uses local storage. A persistent object store and a separate isolated code runner are needed before using all features with students.

## 1. Database

Create a [TiDB Cloud Starter](https://tidbcloud.com/) MySQL-compatible instance within its free quota. Leave spending disabled. Create an empty database named `ibnextstep` and a dedicated user with migration and application rights on that database. Permit the Render service's outbound addresses as needed. Copy the JDBC host and port from Connect.

Set the following only on Render. Use the actual host from the provider without credentials in the URL.

```text
MYSQL_URL=jdbc:mysql://HOST:4000/ibnextstep?sslMode=VERIFY_IDENTITY&connectionTimeZone=UTC
MYSQL_USER=YOUR_DATABASE_USER
MYSQL_PASSWORD=YOUR_DATABASE_PASSWORD
```

TiDB is MySQL-compatible. Validate both Flyway migrations, Hibernate schema checks and native queries against the new service before relying on it. If startup fails, inspect the first database error. Keep TLS verification and schema checks enabled.

## 2. Frontend

Import the GitHub repository into [Vercel](https://vercel.com/new) with branch `main` and root directory `frontend`. Select Vite. Reserve the project URL for the backend origin setting. Use the Hobby plan only for eligible personal, non-commercial use.

## 3. Backend

Create a [Render Blueprint](https://dashboard.render.com/blueprints) from `main` using the root render.yaml. Review that the plan is free before creation. Set the database variables above and enter the following in Render's private environment settings.

- APP_ALLOWED_ORIGINS must match the exact https Vercel origin without a trailing slash.
- Supply BOOTSTRAP_ADMIN_EMAIL and a unique BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters for a new database. Remove them after changing the initial password.
- Enter BREVO_SMTP_LOGIN, BREVO_SMTP_KEY and BREVO_FROM_EMAIL for a verified sender. Port 2525 uses required STARTTLS because Render Free blocks port 587. Check OTP delivery and any Brevo IP restrictions.
- Set GEMINI_API_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT for AI and push. Use a mailto contact for the subject. Keep secrets out of Vercel.
- Set PISTON_BASE_URL only when a private isolated runner is available. Do not expose an unauthenticated execution service to the internet.

Check the assigned Render HTTPS URL at `/api/health`. Both app and mysql must be UP. Free services can take time to wake up.

## 4. Connect and verify

In Vercel, set VITE_API_BASE_URL to the actual Render HTTPS origin and VITE_VAPID_PUBLIC_KEY to the matching public key. Redeploy the frontend. Visit /login directly, sign in with OTP and check the dashboard. Verify a restricted route rejects a signed-out request and confirm push delivery in a supported browser. Test file persistence and code execution separately before announcing availability.

Use the provided onrender.com and vercel.app domains with managed HTTPS. No paid custom domain is required.
