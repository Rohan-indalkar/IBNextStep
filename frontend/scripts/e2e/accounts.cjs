const assert = require('node:assert/strict');
const { toolsFor, date, items } = require('./helpers.cjs');

module.exports = async (stack, s) => {
  const { signIn, pass, client } = toolsFor(stack, s);
  s.admin ??= await signIn('ADMIN', stack.admin, stack.adminPassword);
  const req = s.admin.request;
  const depts = '/admin/departments',
    users = '/admin/users',
    batches = '/admin/batches';
  s.dept ??= await req('POST', depts, { name: 'Computer Engineering' });
  const draft = await req('POST', depts, { name: 'Draft department' });
  await req('PUT', depts + '/' + draft.id, { name: 'Revised department' });
  assert.equal((await req('GET', depts + '/' + draft.id)).name, 'Revised department');
  await req('DELETE', depts + '/' + draft.id);
  assert.ok(!items(await req('GET', depts)).some((row) => row.id === draft.id));
  pass('Department create, edit, read, delete');
  s.course ??= await req('POST', '/admin/courses', {
    name: 'Java foundations',
    description: 'Hands-on development',
  });
  s.batch ??= await req('POST', batches, {
    name: 'Batch_1',
    courseId: s.course.id,
    startDate: date(-14),
    endDate: date(120),
  });
  const group = batches + '/' + s.batch.id;
  s.users ??= {};
  for (const [key, role, firstName] of [
    ['trainer', 'TRAINER', 'Tara'],
    ['hr', 'HR', 'Harish'],
    ['student', 'STUDENT', 'Asha'],
    ['peer', 'STUDENT', 'Dev'],
  ]) {
    const payload = {
      firstName,
      lastName: 'Sample',
      email: key + '@example.test',
      role,
      departmentId: s.dept.id,
      ...(role === 'TRAINER' ? { trainerType: 'TECHNICAL' } : {}),
    };
    s.users[key] ??= await req('POST', users, payload);
    assert.ok(s.users[key].id);
    if (key === 'peer') await req('POST', users, payload, 400);
  }
  await req('PUT', group + '/technical-trainer', { trainerId: s.users.trainer.id });
  const studentIds = [s.users.student.id, s.users.peer.id];
  await req('PUT', group + '/students', { studentIds });
  const saved = await req('GET', group);
  assert.deepEqual([...saved.studentIds].sort(), [...studentIds].sort());
  assert.equal(saved.technicalTrainerId, s.users.trainer.id);
  pass('Course and batch, trainer assignment, student enrollment and duplicate account rejection');
  for (const key of ['trainer', 'student', 'hr']) {
    const { role, email } = s.users[key];
    if (s[key]) continue;
    const initial = stack.mail.take(email, /password below\.\n\n([^\n]+)/);
    s[key] = await signIn(role, email, initial);
  }
  // Keep their sessions, release dashboard charts while other roles work.
  await s.admin.page.goto('about:blank');
  await s.hr.page.goto('about:blank');
  await client()('GET', users, undefined, [401, 403]);
  await s.student.request('GET', users, undefined, 403);
  await s.hr.request('GET', batches, undefined, 403);
  await s.trainer.request('GET', '/student/quizzes', undefined, 403);
  assert.equal(stack.sql('select count(*) from users'), '5');
  pass('Unauthenticated access and three wrong-role API requests refused, five accounts persisted');
};
