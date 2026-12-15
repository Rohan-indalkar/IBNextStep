# IBNextStep frontend delivery

## Run locally

Start in the workspace root. Use a separate PowerShell terminal for each service. The launcher reads MySQL and service credentials from the existing backend .env. Start MySQL and Piston before testing coding assessments.

### Spring Boot

~~~powershell
Set-Location .\IBNextStep\backend
.\run-backend.cmd
~~~

### React and Vite

~~~powershell
Set-Location '.\IBNextStep\ibnextstep-frontend (1)\ibnextstep-frontend'
npm.cmd ci
npm.cmd run dev -- --host localhost --port 5173 --strictPort
~~~

Open [the site](http://localhost:5173), [health](http://localhost:8080/api/health) and [Swagger](http://localhost:8080/swagger-ui/index.html). Existing installations can skip npm ci. VITE_API_BASE_URL accepts a backend origin with or without /api. VITE_VAPID_PUBLIC_KEY in .env.local must match the backend public key. Never put private keys in Vite variables. The AI threshold is read from application.properties when generating the catalog. Set VITE_RESUME_THRESHOLD when the deployed backend uses a different threshold.

### Verification from the frontend folder

~~~powershell
npm.cmd run lint
npm.cmd run build
npm.cmd install --prefix ../../backend/target/uitools --no-save --ignore-scripts playwright-core@1.66.0
node scripts/browser.cjs
~~~

The isolated test runs local Chrome and intercepts API calls with test fixtures. Set CHROME_PATH for another Chromium executable. Test responses are excluded from the production bundle. The test tooling directory is temporary and may be removed by Maven clean.

### Refresh contracts from a running backend

~~~powershell
curl.exe -fsS http://localhost:8080/v3/api-docs -o ../../backend/target/openapi.json
python -X utf8 scripts/catalog.py ../../backend/target/openapi.json
~~~

[Operation index](ENDPOINTS.md) lists the method, screen, access, path and query parameters, request schema and success schema. [OpenAPI](openapi.json) contains the nested fields. Shared /profile, /settings, /dashboard and /work paths use the signed-in role prefix. Admin creates accounts through the directory. The backend has no public registration route. Trainer is the evaluator role. Generated forms use searchable record pickers. Trainers choose an assigned batch, then filter its roster by name or email. Switching batches clears the selection. Settings are saved in this browser across sign-ins. The old trainer/student deep links redirect to the corresponding module.

## Release checks

Use real role accounts and a staging database for final acceptance. Check inbox receipt and OTP verification, password reset, onboarding, PDF review and revision, attendance, evaluation overrides, coding and quiz timing, recruitment decisions, downloads, and a browser push from another account. Verify permissions for records outside the assigned batch. Check for expired credentials and interrupted uploads. The API map records coverage of contracts, not results of executing all operations.

Use HTTPS, serve dist with an index.html fallback for React routes, restrict backend CORS to trusted origins and move the existing source JWT secret to deployment secret storage before public release. The SPA retains the existing localStorage session model. Never commit .env.local or backend/.env.

## Created files

- .env.local
- docs/ENDPOINTS.md
- docs/IMPLEMENTATION.md
- docs/openapi.json
- public/push.js
- scripts/browser.cjs
- scripts/catalog.py
- src/api/catalog.json
- src/api/operations.js
- src/api/push.js
- src/components/Fields.jsx
- src/components/Loading.jsx
- src/components/PushSettings.jsx
- src/components/Records.jsx
- src/context/alerts.js
- src/context/session.js
- src/pages/CodingAttempt.jsx
- src/pages/Overview.jsx
- src/pages/Quiz.jsx
- src/pages/Resume.jsx
- src/pages/Work.jsx
- src/pages/trainer/BatchReview.jsx
- src/styles/platform.css
- src/utils/title.js

## Updated files

- .env.example
- index.html
- public/favicon.svg
- src/api/axiosInstance.js
- src/api/studentAssignmentApi.js
- src/components/Button.jsx
- src/components/FileUpload.jsx
- src/components/Logo.jsx
- src/components/ProtectedRoute.jsx
- src/components/PublicRoute.jsx
- src/components/RoleBasedRoute.jsx
- src/components/Toast.jsx
- src/components/admin/AdminTopbar.jsx
- src/components/admin/Modal.jsx
- src/components/admin/States.jsx
- src/components/admin/StatusBadge.jsx
- src/context/AuthContext.jsx
- src/context/ToastContext.jsx
- src/layouts/DashboardShell.jsx
- src/main.jsx
- src/pages/AccessDenied.jsx
- src/pages/Home.jsx
- src/pages/Login.jsx
- src/pages/admin/AdminDashboard.jsx
- src/pages/admin/PlacementAnalytics.jsx
- src/pages/admin/Settings.jsx
- src/pages/student/AssignmentDetail.jsx
- src/pages/trainer/AssessmentForm.jsx
- src/pages/trainer/AssignmentForm.jsx
- src/pages/trainer/AttendanceMarking.jsx
- src/pages/trainer/QuizForm.jsx
- src/pages/trainer/StudyMaterialForm.jsx
- src/pages/trainer/SubmissionReview.jsx
- src/routes/AppRoutes.jsx
- src/styles/admin.css
- src/styles/global.css

Build outputs under dist and temporary verification logs, scripts and dependencies under backend/target are excluded. ChoiceController adds three role-specific read-only lookups for student batches, HR departments and admin application selection. The Swagger role smoke test checks access to these routes.
