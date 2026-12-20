const assert = require('node:assert/strict');
const { toolsFor, button, instant } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass } = toolsFor(stack, s);
  const req = s.trainer.request,
    { request, page, base } = s.student;
  const root = '/trainer/assessments';
  const allowedLanguages = ['JAVA', 'PYTHON3'];
  const title = 'Greeting practice';
  const draft = await req('POST', root, {
    title,
    batchId: s.batch.id,
    durationMinutes: 60,
    startTime: instant(-5),
    endTime: instant(1440),
    passingMarks: 5,
    maxAttempts: 1,
    allowedLanguages,
  });
  const path = root + '/' + draft.id;
  s.codingId = draft.id;
  const test = {
    title: 'Print Hello World',
    problemStatement: 'Print Hello, World!',
    difficulty: 'EASY',
    marks: 10,
    timeLimitSeconds: 5,
    memoryLimitMb: 256,
    allowedLanguages,
    publicTestCases: [{ input: 'hello world', expectedOutput: 'Hello, World!' }],
    hiddenTestCases: [{ input: 'private example', expectedOutput: 'Hello, World!' }],
  };
  const question = await req('POST', path + '/questions', test);
  const duplicate = await req('POST', path + '/duplicate');
  assert.notEqual(duplicate.id, draft.id);
  assert.equal(duplicate.status, 'DRAFT');
  await req('DELETE', root + '/' + duplicate.id);
  await req('POST', path + '/publish');
  const exam = '/student/assessments/' + draft.id;
  const q = exam + '/questions/' + question.id;
  await s.trainer.page.goto('about:blank');
  await page.goto(base + '/work/assessments');
  const card = page.locator('.examTile').filter({ hasText: title }).first();
  await button(card, 'Start assessment').waitFor();
  await card.getByText('Pending', { exact: true }).waitFor();
  await request('POST', exam + '/start');
  await page.reload();
  await button(card, 'Resume assessment').waitFor();
  const visible = await request('GET', q);
  assert.equal(visible.publicTestCases.length, 1);
  assert.ok(!JSON.stringify(visible).includes('private example'));
  pass('Coding draft, duplicate, delete, publish, pending and resume states, public test visibility');
  const java = {
    language: 'JAVA',
    code: 'class Rohan { public static void main(String args[]) { System.out.println("Hello, World!"); } }',
  };
  const python = { language: 'PYTHON3', code: 'print("Hello, World!")' };
  await request('POST', q + '/draft', java);
  const resumed = await request('POST', exam + '/start');
  assert.ok(JSON.stringify(resumed).includes('class Rohan'));
  if (process.env.E2E_PISTON === 'skip') {
    console.log('SKIP Piston execution and grading');
    s.skipped ??= [];
    s.skipped.push('Piston execution and grading');
  } else {
    for (const sample of [java, python]) {
      const run = await request('POST', q + '/run', sample);
      assert.equal(run.compiled, true);
      assert.equal(
        run.results[0]?.status,
        'ACCEPTED',
        sample.language +
          ' status ' +
          run.results[0]?.status +
          ' ' +
          (run.results[0]?.errorOutput || ''),
      );
      assert.equal(run.results.length, 1);
      assert.equal(run.results[0].actualOutput?.trim(), 'Hello, World!');
      assert.equal(run.results[0].passed, true);
      pass('Local Piston via Spring Boot ' + sample.language + ' Hello, World!');
    }
    const syntax = await request('POST', q + '/run', { ...java, code: java.code.replace(');', ')') });
    assert.equal(syntax.compiled, false);
    assert.equal(syntax.results[0].status, 'COMPILATION_ERROR');
    assert.match(syntax.compilationOutput, /error:/);
    const crash = await request('POST', q + '/run', { ...python, code: 'print(1/0)' });
    assert.equal(crash.compiled, true);
    assert.equal(crash.results[0].status, 'RUNTIME_ERROR');
    assert.match(crash.results[0].errorOutput, /ZeroDivisionError/);
    pass('Java compilation diagnostics and Python runtime errors returned with distinct statuses');
    const incorrect = await request('POST', q + '/run', { language: 'PYTHON3', code: 'print("Wrong")' });
    assert.equal(incorrect.results[0].passed, false);
    assert.equal(incorrect.results[0].actualOutput.trim(), 'Wrong');
    const graded = await request('POST', q + '/submit', java);
    assert.equal(graded.marksAwarded, 10);
    assert.equal(graded.testCaseResults.length, 2);
    const hidden = graded.testCaseResults.find((tc) => tc.hidden);
    assert.ok(hidden.passed && hidden.expectedOutput == null && hidden.actualOutput == null);
    pass('Wrong answer reported, Java submit scored both cases and withheld hidden outputs');
  }
  const final = await request('POST', exam + '/complete');
  assert.equal(final.status, 'SUBMITTED');
  if (process.env.E2E_PISTON !== 'skip') assert.equal(final.totalMarksAwarded, 10);
  await request('POST', exam + '/start', undefined, 400);
  await page.reload();
  await card.getByText('Assessment submitted', { exact: true }).waitFor();
  assert.equal(await button(card, 'Start assessment').count(), 0);
  pass('Assessment completed, no second start button and attempt limit enforced');
  const next = await req('POST', path + '/duplicate');
  await req('POST', root + '/' + next.id + '/publish');
  const warning = '/student/assessments/' + next.id;
  await request('POST', warning + '/start');
  for (const [i, type] of ['COPY_ATTEMPT', 'PASTE_ATTEMPT', 'FULLSCREEN_EXIT'].entries()) {
    const result = await request('POST', warning + '/warning', { type });
    assert.equal(result.strikes, i + 1);
    assert.equal(result.autoSubmitted, i === 2);
  }
  const latest = (await request('GET', '/student/assessments')).find((a) => a.id === next.id);
  assert.equal(latest.attemptStatus, 'AUTO_SUBMITTED_VIOLATION');
  await req('POST', root + '/' + next.id + '/archive');
  pass('Three combined warnings, automatic submission, persisted status and archive');
};
