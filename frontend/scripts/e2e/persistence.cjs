const assert = require('node:assert/strict');
const { toolsFor } = require('./helpers.cjs');

module.exports = async (stack, s) => {
  const { signIn, pass } = toolsFor(stack, s);
  for (const context of stack.browser.contexts()) await context.close();
  const count = +stack.sql('SELECT count(*) FROM upload_chunks');
  assert.ok(count > 0, 'Expected database uploads');
  await stack.restart({ runnerOffline: true });
  assert.equal(+stack.sql('SELECT count(*) FROM upload_chunks'), count);
  assert.equal(stack.sql('SELECT count(*) FROM users'), '5');
  assert.equal(stack.sql('SELECT count(*) FROM flyway_schema_history WHERE success = 0'), '0');
  const { request } = await signIn('STUDENT', s.student.email, s.student.password, false);
  const materials = await request('GET', '/student/study-materials');
  const material = materials.find((row) => row.id === s.material.id);
  const pdf = await request(
    'GET',
    '/student/study-materials/' + material.id + '/files/' + material.files[0].fileId + '/download',
  );
  assert.ok(s.pdf.equals(pdf), 'Material bytes changed after restart');
  assert.ok(
    s.pdf.equals(await request('GET', '/hiring/' + s.offerId + '/letter')),
    'Offer letter changed after restart',
  );
  assert.ok(
    (await request('GET', '/student/placements/applications')).some(
      (row) => row.id === s.offerId && row.joinedAt,
    ),
  );
  assert.ok(
    (await request('GET', '/student/results')).some(
      (row) => row.correctAnswers === 1 && row.wrongAnswers === 1,
    ),
  );
  const exams = await request('GET', '/student/assessments');
  assert.equal(exams.find((e) => e.id === s.codingId).attemptStatus, 'SUBMITTED');
  pass(
    'Backend restart, migrations, accounts, files, joining, quiz results and assessment history persisted',
  );

  const trainer = await signIn('TRAINER', s.trainer.email, s.trainer.password, false);
  const draft = await trainer.request('POST', '/trainer/assessments/' + s.codingId + '/duplicate');
  await trainer.request('POST', '/trainer/assessments/' + draft.id + '/publish');
  const route = '/student/assessments/' + draft.id;
  await request('POST', route + '/start');
  const endpoint = route + '/questions/' + draft.questionIds[0];
  const sample = { language: 'PYTHON3', code: 'print("Hello, World!")' };
  for (const action of ['run', 'submit']) {
    const unavailable = await request('POST', endpoint + '/' + action, sample, 503);
    assert.match(unavailable.message, /Code runner unavailable/i);
  }
  await request('POST', endpoint + '/draft', sample);
  const session = await request('POST', route + '/start');
  assert.ok(session.drafts[draft.questionIds[0]].code === sample.code);
  await request('POST', route + '/complete');
  pass(
    'Disconnected runner reports 503 on Run and Submit while draft saving and resume remain available',
  );
};
