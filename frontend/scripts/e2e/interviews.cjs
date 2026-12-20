const assert = require('node:assert/strict');
const { toolsFor, date, button, items } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass, snap, fits } = toolsFor(stack, s);
  const { page, request, base } = s.trainer;
  const root = '/trainer/mock-interviews';
  const day = date(3),
    target = day + 'T04:30:00.000Z';
  const batchId = s.batch.id,
    studentId = s.users.student.id;
  const messageCount = () => s.websockets.filter((x) => x === 'STUDENT MESSAGE').length;
  const before = messageCount();
  const schedule = {
    batchId,
    studentIds: [studentId],
    interviewType: 'TECHNICAL',
    scheduledAt: target,
    durationMinutes: 30,
    notes: 'Discuss arrays and algorithms',
  };
  const [meeting] = await request('POST', root, schedule);
  const path = root + '/' + meeting.id;
  assert.equal(meeting.status, 'SCHEDULED');
  await page.goto(base + '/work/mock-interviews');
  const open = button(page, 'Open interview');
  await open.first().waitFor();
  await button(page, /^Filters/).click();
  const form = page.getByRole('form', { name: 'Filter mock interviews' });
  await form.getByRole('combobox', { name: 'Batch' }).selectOption(batchId);
  await form.getByRole('radio', { name: /Asha Sample/ }).check();
  await form.getByRole('combobox', { name: 'Interview type', exact: true }).selectOption('TECHNICAL');
  await form.getByRole('combobox', { name: 'Status', exact: true }).selectOption('SCHEDULED');
  await form.getByLabel('Scheduled from').fill(day + 'T08:42');
  await form.getByLabel('Scheduled to').fill(day + 'T07:42');
  await form.getByRole('alert').waitFor();
  assert.equal(await button(page, 'Apply filters').isDisabled(), true);
  await form.getByLabel('Scheduled to').fill(day + 'T11:42');
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 910 });
    await fits(page);
    await snap(page, 'filters-' + width);
  }
  const response = page.waitForResponse(
    (r) => r.url().includes(root + '?') && r.url().includes('scheduledFrom'),
  );
  await button(page, 'Apply filters').click();
  const result = await response;
  const params = new URL(result.url()).searchParams;
  assert.equal(params.get('scheduledFrom'), day + 'T03:12:00.000Z');
  assert.equal(params.get('scheduledTo'), day + 'T06:12:00.000Z');
  assert.equal(params.get('studentId'), studentId);
  assert.equal(result.status(), 200);
  assert.ok(items((await result.json()).data).some((row) => row.id === meeting.id));
  await open.first().waitFor();
  const actual = new URLSearchParams(params);
  actual.set('scheduledFrom', '2026-12-20T03:12:00.000Z');
  actual.set('scheduledTo', '2026-12-20T06:12:00.000Z');
  assert.ok(Array.isArray(items(await request('GET', root + '?' + actual))));
  pass(
    'Trainer interview search, screenshot range, matching future appointment, invalid range guard and phone layout',
  );
  await stack.until(() => messageCount() > before, 'student live WebSocket notification', 8000);
  pass('Student received a WebSocket notification on scheduling');
  await s.student.page.goto(s.student.base + '/work/mock-interviews');
  await s.student.page.getByText(schedule.notes, { exact: true }).first().waitFor();
  await request('PUT', path + '/reschedule', {
    scheduledAt: day + 'T05:00:00.000Z',
    durationMinutes: 45,
  });
  const record = async () =>
    (await s.student.request('GET', '/student/learning-record')).interviews.find(
      (row) => row.id === meeting.id,
    );
  assert.equal((await record()).minutes, 45);
  await request('PATCH', path + '/conducted');
  await request('POST', path + '/evaluation', {
    scores: { Java: 8, Communication: 10 },
    strengths: ['Clear examples'],
    weaknesses: ['Pacing'],
    improvementSuggestions: ['Practice recursion'],
    additionalComments: 'Strong reasoning',
  });
  assert.equal((await record()).score == null, true);
  await request('PATCH', path + '/publish');
  assert.equal((await record()).score, 9);
  await s.student.page.reload();
  await s.student.page.getByText('Clear examples', { exact: true }).first().waitFor();
  const [other] = await request('POST', root, { ...schedule, scheduledAt: date(5) + 'T04:30:00.000Z' });
  await request('PATCH', root + '/' + other.id + '/cancel', { reason: 'Class rescheduled' });
  assert.equal((await request('GET', root + '/' + other.id)).status, 'CANCELLED');
  pass(
    'Interview invitation, reschedule, attendance, private draft feedback, published score and cancellation',
  );
};
