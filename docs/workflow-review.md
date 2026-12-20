# IBNextStep workflow release

## Walkthrough

| Role | Starting point | What to check |
| --- | --- | --- |
| Student | Dashboard and My courses | Open upcoming work, filter study materials, submit an assignment and reopen the receipt. Check completed quizzes, coding attempts, trainer feedback and attendance projections under My progress. |
| Student | Career and Placements | Check resume feedback, mock interviews, practice suggestions and each drive's eligibility criteria. Apply, follow the interview timeline and review a released letter before responding. |
| Trainer | Classroom and Attendance | Open a batch, mark attendance, undo a mark, save, then correct an existing entry with a reason. Compare monthly attendance and open an individual learner's record. |
| Trainer | Assessments | Save a manual or AI draft, reorder and preview questions, then publish or schedule. Check submissions and feedback. A coding preview contains public test cases only. Student quiz order may be randomized. |
| Trainer | Career support | Open a student's resume, inspect version history and AI analysis, then review the decision before sending feedback. |
| HR | Recruitment | Create a company and drive, upload the brochure, publish, review applicants and schedule rounds. Check the interview calendar and conversion report. |
| HR | Outcomes | Select an applicant, release a PDF letter, and record joining after acceptance. Declining an offer prevents joining. External offers can also be recorded manually. |
| Admin | User management, Academics and Reports | Record admission from a student profile, inspect eligibility rules, compare batches and department placements, and check the certificate register, audit logs and system health. |

The inbox uses role-specific destinations. Existing notifications without a matching destination still show the message. Database-backed notifications are stored before external delivery. For transactional changes, external messages wait for commit.

## Release checks

- Run frontend lint, build and the similarity tests. Run the browser script in the default, LEARNING, ASSESSMENTS and WORKFLOWS modes separately. The scripts use fixtures and simulated camera checks.
- Run Maven tests with an isolated MySQL database. The offer test reads the HR result back before confirming joining and checks student access restrictions.
- Flyway V7 adds notification destinations, offer response and file fields, and lookup indexes. Check the backend health and the new hiring and quiz routes before relying on the new screens. Retain the additive columns if the app needs to roll back.
- Verify a real device camera, live AI, email and push delivery separately. Code execution requires a configured isolated Piston service. The browser cannot prevent operating-system shortcuts.
