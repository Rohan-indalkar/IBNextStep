# End-to-end checks for IBNextStep

Use this suite before releasing a change that affects more than one role. It launches the packaged Spring Boot application and a Vite production build in Chrome. The browser and the test setup use the same real HTTP APIs. Setup also calls APIs directly to create fixtures and to check what the browser saved.

## Run locally

You need JDK 21 or later, Maven, Node 22.12 or later, Chrome, Docker with Linux containers and the MySQL 8.4 image. The default run expects a dedicated test Piston service at `http://127.0.0.1:2000/api/v2` with Java and Python installed. Use an isolated development runner. The suite submits only fixed test programs. It does not provision or change the runner.

From the repository root, run each command in order and stop if a command fails.

```sh
cd backend
mvn -Dmaven.test.skip=true package
cd ../frontend
npm ci
npm install --no-save --package-lock=false playwright-core@1.66.0
npm run test:e2e
```

The Maven command packages the application. The browser suite runs separately. To run backend unit and integration tests as well, use the disposable database setup in [the verification workflow](../.github/workflows/verify.yml). Keep that database separate from development and production. Use `-Dpiston.live=true` and set `PISTON_BASE_URL` to the loopback test runner to include the optional Piston tests.

* Set `CHROME_PATH` if Chrome is outside the default Windows location. On Linux, for example, run `export CHROME_PATH="$(command -v google-chrome)"` first.
* Leave ports 14178 and 18743 free. The suite binds the UI, API, database and test inbox to loopback. MySQL and SMTP ports are assigned dynamically.
* To check the other workflows on a machine without Piston, set `E2E_PISTON=skip` for that run. The report will list the skipped execution checks. This mode cannot verify grading.
* Each run creates a new disposable MySQL container, uses Flyway to initialize it and generates new credentials for five synthetic accounts. The local SMTP inbox accepts only `@example.test` recipients. No production login is needed.
* A nonzero exit code means a check or setup failed. The console identifies the current workflow and prints a summary after all checks pass. Screenshots, the compiled test UI and Spring Boot logs stay under `backend/target/e2e-*`. Keep the logs private.
* The suite closes Chrome, the inbox and the HTTP servers and stops its disposable container on completion. It leaves any pre-existing Piston service alone.

## What the suite checks

| Area | Evidence |
| --- | --- |
| Access | First login for every role, password changes, recovery, optional email verification, rejection of old codes, role permissions |
| Admin | Department edits, enrollment, trainer and course assignment, duplicate user protection, certificate issuance, public verification and revocation |
| Interviews | Asia/Kolkata filters, date range validation, WebSocket delivery, rescheduling, private feedback, published results and cancellation |
| Attendance | Mark and undo, save a filtered register, correct an entry, refresh and verify the student calendar and spreadsheet |
| Learning | Materials, assignment submission, grading, feedback, PDFs checked byte for byte, quiz resume and grading, warning limits |
| Coding | Drafts and attempts, desktop rules, public and hidden cases, Java and Python runs, compiler errors, runtime failures, scoring and submitted states |
| Recruitment | Publish a vacancy with brochure, apply, shortlist, schedule a round, record a decision, issue and accept an offer and verify joining totals |
| Career support | Resume versions, trainer feedback and approval, mentor history and recovery from a failed request |
| Navigation | Open each sidebar page and check content and horizontal overflow at 1366, 390 and 320 pixels |
| Recovery | Restart Spring Boot on the same database, check records and file bytes, verify that a missing runner returns HTTP 503 without disabling drafts |

The camera check uses a blank video stream and simulated face presence in a local browser context. The browser checks use viewport emulation. Test with a physical webcam and a phone before relying on those devices. The suite does not call a paid AI provider, deliver external mail, verify a production Piston host or exercise every possible form combination.

## Hosted sign-in regression

Build the frontend with `VITE_API_BASE_URL=https://ibnextstep.onrender.com` and run `node scripts/hosted-login.cjs` from `frontend`. Chrome loads the local build with simulated networking and time. One test keeps the backend unavailable for more than two minutes and checks for exactly one sign-in request after recovery. Another verifies the timeout without submitting credentials.
