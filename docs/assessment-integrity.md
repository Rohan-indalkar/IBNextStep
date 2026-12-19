# Coding assessment safeguards

This workflow applies to student coding assessments. Quizzes use a separate workflow.

## Before class

- Tell students to use a laptop or desktop with a webcam, a current browser, HTTPS, camera permission and browser fullscreen support. Check the actual browser and lighting in advance. Provide a supervised alternative for students who cannot use the camera or fullscreen.
- Students can browse their assignments on a phone. The interface checks mobile signals and the API rejects mobile user agents and mobile client hints on attempt routes. Device detection is best effort.
- Use **Enable camera** to check framing. The browser requests video only. The application runs MediaPipe BlazeFace locally. It does not save or upload pictures, video, audio, face coordinates or identity templates. It checks the number of visible faces, without identifying anyone.
- **Enter fullscreen and start** begins or resumes a timed attempt. Reopening an attempt does not reset the deadline or strikes. Save drafts and explicitly submit solutions for credit before finishing.

## During the assessment

- Tab hiding, sustained loss of window focus, leaving fullscreen and blocked clipboard or drop actions count toward three combined strikes per attempt. Closely spaced focus, visibility and fullscreen events are grouped to limit duplicate warnings.
- Camera interruptions suspend editing. A missing face or multiple faces for about four seconds also suspend editing. The timer keeps running. Sustained camera or face issues are reported after about six seconds. Two successful checks restore the camera requirement.
- Camera events and developer-tool shortcut attempts are review flags only. They do not count toward automatic submission. The browser cannot reliably detect an open developer console.
- The server enforces the deadline and ends the session after three reported strikes. Only submitted solutions count toward marks. A warning is not evidence of intent. System dialogs, poor lighting, assistive technology, lost connectivity or device changes can affect detection.
- The browser supplies visibility and camera signals. This is not a locked operating system. It cannot prevent external devices, guarantee event delivery or distinguish every device type.

## Trainer review

Open **Assessments**, select **View assessment**, then **View submissions**. Check the attempt, event timeline and scores. The score summarizes selected warning types. It is unrelated to marks. Event metadata is stored with the attempt. Apply your institute's access and retention policies.

The report compares the latest submitted code per student, question and language using normalized token sequences. It skips answers under 40 tokens and flags at least 80% Jaccard overlap of seven-token sequences. Formatting, comments, renamed variables and literal values are normalized heuristically. Common templates can match. Review both solutions and discuss them with the students before deciding on any action.

## Maintenance

The local model is Google MediaPipe BlazeFace short-range float16, revision 1, at the source URL in frontend/src/pages/faceCheck.js. Vite bundles the matching WebAssembly loaders and binaries from @mediapipe/tasks-vision at build time. The database requires Flyway V6. Deploy the backend first. Run the isolated database tests and the frontend assessment browser check with ASSESSMENTS=1 after building. Browser tests use synthetic media and mock assessment endpoints.
