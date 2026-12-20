# IBNextStep demo walkthrough

Use a test environment for edits. Use separate browser profiles for Admin, Trainer, Student and HR so each session stays signed in. Choose one batch and follow the same student from enrollment to joining. Add a second student for attendance and performance comparisons.

## Start the project

Open [IBNextStep](https://ibnextstep.vercel.app) for a hosted demo. Open the login page early in case the backend needs to wake up.

For local development, follow [the setup guide](../DEPLOY.md). On Windows with Docker Desktop running and a configured local `.env`, run `start-project.cmd` from the repository. Run `docker compose ps` and open the published web port. For Java and Python execution use the isolated Piston setup in the guide. Confirm your test email delivery and use a PDF containing demo content.

## Run the workflows in order

| Step | Role and module | Action and expected outcome |
| --- | --- | --- |
| 1 | Admin · Departments, Courses | Create Computer Engineering and Java Foundations. |
| 2 | Admin · Trainers, HR users, Students | Create the accounts with test inboxes. Check duplicate email handling. |
| 3 | Admin · Batches | Create a batch with dates covering today, select the course, assign the trainer and enroll both students. |
| 4 | Admin · Evaluation rubrics, Announcements | Define criteria and send a welcome announcement. |
| 5 | All roles · Dashboard, Inbox, Profile, Settings | Change the first password, confirm the correct role and navigation, open notifications, switch theme and try app installation if supported. |
| 6 | Trainer · Batches, Students, Courses | Check the roster before publishing work. |
| 7 | Trainer · Attendance, History & reports | Mark the class present, undo, mark one absent and save. Correct one entry with a reason. Compare the report with Student → Attendance. |
| 8 | Trainer → Student · Study materials | Publish a PDF to the batch. Download it as the student and verify the contents. |
| 9 | Trainer → Student → Trainer · Assignments | Set a future deadline. Submit a written answer and attachment. Give feedback and confirm it appears to the student. |
| 10 | Trainer · Quizzes | Create a manual quiz, add two questions, review answers, reorder and publish. Try AI generation separately if configured. |
| 11 | Student · Quizzes, Results | Answer, save, resume and submit. Check Completed, marks and incorrect answers. |
| 12 | Trainer · Coding assessments | Create a draft with an active time window. Add a manual or AI-generated question, review its sample and hidden tests and publish. Use a duplicate for destructive tests. |
| 13 | Student · Coding assessments | On a laptop allow camera access, enter fullscreen and save a draft. Run an incorrect program, fix it, run again, submit the solution and finish the assessment. Confirm the submitted badge. |
| 14 | Trainer · Coding assessments, Evaluations, Student progress | Review the submitted code and warning events. Evaluate using the rubric, then compare student progress and the student’s own results. |
| 15 | Student → Trainer · Resume, Resume reviews | Upload a PDF, request changes, upload a revision and approve it. |
| 16 | Trainer → Student · Mock interviews | Schedule an interview, filter by date and batch, check the invitation, reschedule, mark conducted and publish scores and feedback. |
| 17 | Student · Placement readiness, My achievements, AI mentor | Review gaps and achievements. Outside an active exam, ask for study advice if the AI provider is configured. |
| 18 | HR · Companies, Placements | Add an employer, create a drive with a future deadline, upload the brochure and publish. |
| 19 | Student · Placements, Applications | Open the drive, confirm eligibility, download the brochure, apply and track the application. |
| 20 | HR · Applications, Interview calendar | Shortlist, schedule a round and confirm the time in the student calendar. Record feedback and select the candidate. |
| 21 | HR → Student → HR · Selected students, Offer letters, Joining status | Release an offer PDF, accept it as the student, record joining as HR and close the drive. |
| 22 | Admin · Hiring outcomes, Placement analytics, Reports, Batch comparison | Verify the new outcome, department totals and trends. Use two batches for comparisons. |
| 23 | Admin → Student · Certificates | Confirm completion for a test student and issue a certificate. Open it as the student. Enter the code at [public verification](https://ibnextstep.vercel.app/verify). Only revoke a disposable demo certificate. |
| 24 | Admin · Audit logs, System health | Review recent operations and backend availability. |
| 25 | All roles · Account security | Test sign-out, password recovery and optional two-factor verification using a test inbox. |

For repeatable regression testing see [the E2E guide](e2e.md). This walkthrough includes optional features that depend on configured external services.
