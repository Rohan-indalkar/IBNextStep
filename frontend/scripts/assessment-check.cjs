const assert = require('node:assert/strict');
module.exports = async function checkAssessment(page, url) {
  let assessment,
    questions = [],
    copy = [],
    published = false;
  const warnings = [];
  let submitted = false;
  let runs = 0;
  let draft;
  const handler = async (r) => {
    const req = r.request(),
      path = new URL(req.url()).pathname.replace('/api', '');
    const reply = (data) =>
      r.fulfill({
        json: { success: true, data },
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    if (req.method() === 'OPTIONS') return r.fallback();
    if (path === '/trainer/batches/mine') return reply([{ id: 'b1', name: 'Practice batch' }]);
    if (!path.includes('/assessments')) return r.fallback();
    const body = req.postData() ? req.postDataJSON() : null;
    if (path === '/trainer/assessments') {
      if (body) {
        assessment = { ...body, id: 'a1', status: 'DRAFT', questionIds: [] };
        return reply(assessment);
      }
      return reply({ content: assessment ? [assessment] : [], totalPages: 1 });
    }
    if (path.endsWith('/a2/questions')) return reply(copy);
    if (path.endsWith('/a2/questions/q1')) {
      copy.shift();
      return reply(null);
    }
    if (path.endsWith('/questions/generate'))
      return reply([
        {
          title: 'AI double',
          problemStatement: 'Double n',
          marks: 10,
          allowedLanguages: ['JAVA'],
          publicTestCases: [{ input: '2', expectedOutput: '4' }],
          hiddenTestCases: [{ input: '3', expectedOutput: '6' }],
        },
      ]);
    if (path.endsWith('/questions/ai') || path.endsWith('/a1/questions')) {
      if (body)
        for (const q of [body].flat()) questions.push({ ...q, id: 'q' + (questions.length + 1) });
      assessment.questionIds = questions.map((q) => q.id);
      return reply(questions);
    }
    if (path.endsWith('/test-cases')) return reply(questions[0].publicTestCases);
    if (path.endsWith('/publish')) {
      published = true;
      assessment.status = 'PUBLISHED';
      return reply(assessment);
    }
    if (path === '/student/assessments')
      return reply(
        published
          ? [
              assessment,
              {
                ...assessment,
                id: 'finished',
                title: 'Finished test',
                attemptStatus: 'SUBMITTED',
                attemptsUsed: 1,
                maxAttempts: 1,
              },
            ]
          : [],
      );
    if (path.endsWith('/draft')) {
      draft = body;
      return reply(null);
    }
    if (path.endsWith('/run')) {
      runs += 1;
      if (runs === 1)
        return reply({
          compiled: true,
          results: [{ passed: false, status: 'TIME_LIMIT_EXCEEDED', actualOutput: '', expectedOutput: '4' }],
        });
      if (runs === 2)
        return r.fulfill({
          status: 503,
          json: { success: false, message: 'Code runner unavailable. Your code could not be evaluated.' },
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
      return reply({
        compiled: true,
        results: [{ passed: false, status: 'RUNTIME_ERROR', errorOutput: 'Exception during execution' }],
      });
    }
    if (path.endsWith('/complete')) {
      submitted = true;
      return reply({ status: 'SUBMITTED' });
    }
    if (path.endsWith('/start'))
      return reply({
        assessmentId: 'a1',
        startedAt: new Date().toISOString(),
        drafts: {},
      });
    if (path.endsWith('/sessions'))
      return reply([
        {
          id: 'session1',
          studentId: 'test',
          attemptNumber: 1,
          needsReview: true,
          status: 'AUTO_SUBMITTED_VIOLATION',
          cheatingScore: 25,
        },
      ]);
    if (path.endsWith('/warnings'))
      return reply(
        warnings.map((type, id) => ({
          id,
          type,
          sessionId: 'session1',
          occurredAt: new Date().toISOString(),
        })),
      );
    if (path.endsWith('/warning')) {
      warnings.push(body.type);
      return reply({
        strikes: warnings.length,
        autoSubmitted: warnings.length >= 3,
      });
    }
    if (path.endsWith('/questions/q1')) {
      if (req.method() === 'PUT') Object.assign(questions[0], body);
      if (req.method() === 'DELETE') questions.shift();
      return reply(questions[0]);
    }
    if (path.endsWith('/duplicate')) {
      copy = structuredClone(questions);
      return reply({ ...assessment, id: 'a2', status: 'DRAFT' });
    }
    if (path.endsWith('/a2')) return reply({ ...assessment, id: 'a2', status: 'DRAFT' });
    if (path.endsWith('/archive')) {
      assessment.status = 'ARCHIVED';
      return reply(assessment);
    }
    if (path.endsWith('/submissions'))
      return reply([
        {
          id: 's',
          studentId: 'test',
          questionId: 'q1',
          code: 'print(42)',
          status: 'ACCEPTED',
          marksAwarded: 10,
        },
      ]);
    if (path.endsWith('/a1')) {
      if (body) Object.assign(assessment, body);
      return reply(assessment);
    }
    return reply([]);
  };
  await page.route('**/api/**', handler);
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const fill = (name, value) => page.getByLabel(name, { exact: true }).fill(value);
  const accept = (d) => d.accept();
  page.on('dialog', accept);
  try {
    await page.setViewportSize({ width: 375, height: 830 });
    await page.goto(url + '/trainer/work/assessments');
    await click('New assessment');
    await fill('Assessment title', 'Test quiz');
    await page.locator('[name=batchId]').selectOption('b1');
    await click('Create draft and add questions');
    await click('Write question');
    await fill('Question title', 'Triple');
    await fill('Problem statement', 'Triple a number');
    await fill('Test input', '4');
    await fill('Expected output', '12');
    await click('Save question');
    await click('Edit details');
    await fill('Assessment title', 'New title');
    await click('Save changes');
    await page.getByText('New title').waitFor();
    await click('Edit question');
    await fill('Question title', 'Triple number');
    await click('Save question');
    await page.getByText('1. Triple number').waitFor();
    await click('Generate with AI');
    await fill('Topic', 'Arithmetic');
    await click('Generate questions');
    await fill('Question title', 'Reviewed double');
    await click('Save 1 to draft');
    await page.getByText('2. Reviewed double').waitFor();
    assert.equal(questions[1].hiddenTestCases[0].expectedOutput, '6');
    assert.equal(questions[0].publicTestCases[0].expectedOutput, '12');
    assert(!published);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await click('Publish and notify students');
    await page.getByText('Published to the selected batch.').waitFor();
    assert(published);
    await page.addInitScript(() => {
      if (!location.pathname.startsWith('/student/')) return;
      Object.defineProperty(navigator, 'userAgentData', {
        value: { mobile: innerWidth < 700 },
      });
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        setInterval(() => ctx.fillRect(0, 0, 200, 200), 100);
        return canvas.captureStream(10);
      };
    });
    await page.goto(url + '/student/work/assessments');
    await page.getByText('Laptop or desktop required').waitFor();
    await page.setViewportSize({ width: 1366, height: 860 });
    await page.reload();
    page.setDefaultTimeout(22000);
    const vision = require('fs')
      .readdirSync('dist/assets')
      .find((x) => x.startsWith('vision_bundle-') && x.endsWith('.js'));
    await page.evaluate(async (file) => {
      const m = await import('/assets/' + file);
      const detector = m.FaceDetector || Object.values(m).find((x) => x?.prototype?.detectForVideo);
      const original = detector.prototype.detectForVideo;
      detector.prototype.detectForVideo = function (...args) {
        const result = original.apply(this, args);
        return window.simulateFace ? { detections: [{}] } : result;
      };
    }, vision);
    await page.getByText('Assessment submitted', { exact: true }).waitFor();
    if (
      await page
        .getByText('Finished test')
        .locator('xpath=ancestor::article')
        .getByText('Start assessment')
        .count()
    )
      throw Error('Finished attempt can restart');
    await click('Start assessment');
    await click('Enable camera');
    await page.getByText('Face out of view').waitFor();
    await page.evaluate(() => (window.simulateFace = true));
    await click('Enter fullscreen and start');
    await page.locator('.monaco-editor').first().waitFor();
    await page.evaluate(() => (window.simulateFace = false));
    await page.getByText(/Editing paused/).waitFor();
    await page.evaluate(() => (window.simulateFace = true));
    await page.getByText(/Editing paused/).waitFor({ state: 'hidden' });
    const editor = page.locator('.monaco-editor').first();
    await editor.locator('.view-lines').first().click({ position: { x: 10, y: 8 } });
    await page.keyboard.insertText('class Main {}');
    await click('Run code');
    const output = page.locator('.runOutput');
    await output.getByRole('heading', { name: 'Time limit exceeded' }).waitFor();
    await page.getByText('Draft saved', { exact: true }).waitFor();
    assert.equal(draft.code, 'class Main {}');
    await click('Run code');
    await page.locator('.editorPane [role=alert]').filter({ hasText: /Code runner unavailable/ }).waitFor();
    assert.equal(await output.count(), 0);
    await click('Run code');
    await output.getByRole('heading', { name: 'Runtime error' }).waitFor();
    await output.getByText('Exception during execution').waitFor();
    console.log('Draft after immediate run, timeout, offline runner, and program errors passed');
    if (process.env.EXIT_CHECK) {
      await page.evaluate(() => document.exitFullscreen());
      await click('Yes, submit and leave');
      await page.getByRole('heading', { name: 'Assessment submitted' }).waitFor();
      assert.ok(submitted);
      assert.equal(await page.locator('.monaco-editor').count(), 0);
      console.log('Fullscreen exit and confirmed submission passed');
      return;
    }
    await click('Leave assessment');
    await page.getByRole('alertdialog').waitFor();
    await click('No, return to assessment');
    await page.keyboard.press('Control+v');
    await page.getByText('Warnings 1/3').waitFor();
    await page.keyboard.press('Control+c');
    await page.getByText('Warnings 2/3').waitFor();
    await page.evaluate(() => document.exitFullscreen());
    await page.getByText('Automatically submitted after three violations.').waitFor();
    assert.deepEqual(warnings, ['PASTE_ATTEMPT', 'COPY_ATTEMPT', 'FULLSCREEN_EXIT']);
    console.log(
      'Mobile restriction, local face detector on blank video, simulated face, fullscreen and warnings passed',
    );
    await page.goto(url + '/trainer/work/assessments');
    await click('View assessment');
    await click('View submissions');
    await page.getByText(/Review requested/).click();
    await page.getByText(/FULLSCREEN EXIT/).waitFor();
    await page
      .getByText(/ACCEPTED/)
      .first()
      .click();
    await page.getByText('print(42)').waitFor();
    await click('Back to assessment');
    await click('Duplicate');
    await click('Delete question');
    await page.getByText('1. Reviewed double').waitFor();
    await click('Delete draft');
    await page.getByText('Draft deleted.').waitFor();
    await click('Archive');
    await page.getByText('Assessment archived.').waitFor();
    console.log('Edit, delete, duplicate, archive and submissions passed');
    console.log('Manual question, AI review, tests, publication and student editor passed');
  } finally {
    page.off('dialog', accept);
    await page.unroute('**/api/**', handler);
  }
};
