const assert = require('node:assert/strict');
const { toolsFor, button } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass, fits, snap } = toolsFor(stack, s);
  const req = s.trainer.request,
    { request, page, base } = s.student;
  const root = '/trainer/quizzes';
  const details = {
    title: 'Core Java quiz',
    topic: 'Classes',
    prompt: 'Java basics',
    batchId: s.batch.id,
    questionTypes: ['MCQ'],
    difficulty: 'EASY',
    durationMinutes: 25,
    questionCount: 2,
    passingPercentage: 60,
  };
  const quiz = await req('POST', root + '/manual', details);
  const path = root + '/' + quiz.id;
  const question = {
    type: 'MCQ',
    marks: 1,
    difficulty: 'EASY',
    questionText: 'Which keyword declares a class?',
    options: ['class', 'def', 'var', 'fun'],
    correctAnswer: 'class',
    explanation: 'Use class.',
  };
  await req('POST', path + '/questions', { question });
  const saved = await req('POST', path + '/questions', {
    question: {
      ...question,
      questionText: 'Which keyword identifies an interface?',
      options: ['interface', 'extends', 'implements', 'public'],
      correctAnswer: 'interface',
      explanation: 'Use interface.',
    },
  });
  const order = saved.questions.map((q) => q.order).reverse();
  const changed = await req('PUT', path + '/order', order);
  assert.equal(changed.questions[0].question.questionText, 'Which keyword identifies an interface?');
  await req('POST', path + '/publish');
  pass('Manual quiz authoring, two questions, reorder and publication');
  await page.goto(base + '/work/quizzes?item=' + quiz.id);
  await button(page, 'Start quiz').click();
  const chosen = page.getByRole('radio', { name: 'class', exact: true });
  await chosen.check();
  const save = page.waitForResponse((r) => r.url().endsWith('/' + quiz.id + '/autosave'));
  await button(page, 'Save progress').click();
  assert.equal((await save).status(), 200);
  await page.reload();
  await button(page, 'Resume quiz').click();
  await chosen.waitFor();
  assert.ok(await chosen.isChecked(), 'Quiz lost the saved answer');
  await page.getByRole('radio', { name: 'public', exact: true }).check();
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, 'Submit quiz').click();
  await page.getByRole('heading', { name: 'Quiz submitted' }).waitFor();
  await button(page, 'Back to quizzes').click();
  await page.reload();
  const card = page.getByRole('article').filter({ hasText: 'Core Java quiz' }).first();
  await card.getByText(/^completed$/i).waitFor();
  assert.equal(await button(card, 'Start quiz').count(), 0);
  const result = (await request('GET', '/student/results')).find((r) => r.quizId === quiz.id);
  assert.equal(result.correctAnswers, 1);
  assert.equal(result.wrongAnswers, 1);
  assert.equal(result.obtainedMarks, 1);
  assert.equal(result.totalMarks, 2);
  assert.equal(result.passed, false);
  await card.getByRole('link', { name: 'View results' }).click();
  await page.waitForURL('**/work/results?item=' + quiz.id);
  await page.getByText('1 / 2 marks', { exact: true }).first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await fits(page);
  await snap(page, 'results-mobile');
  await page.setViewportSize({ width: 1366, height: 920 });
  pass('Quiz resume, browser submission, 1/2 grade, completed state, linked result and phone layout');
  const secure = await req('POST', root + '/manual', {
    ...details,
    title: 'Quiz warnings',
    questionCount: 1,
  });
  await req('POST', root + '/' + secure.id + '/questions', { question });
  await req('POST', root + '/' + secure.id + '/publish');
  const exam = '/student/quizzes/' + secure.id;
  const questions = await request('POST', exam + '/start');
  assert.equal(questions.length, 1);
  assert.ok(!questions[0].correctAnswer && !questions[0].explanation);
  for (let i = 1; i <= 3; i++) {
    const flags = await request('POST', exam + '/violation', { type: 'TAB_SWITCH' });
    assert.equal(flags.warningNumber, i);
    assert.equal(flags.autoSubmitted, i === 3);
  }
  assert.equal((await request('GET', exam)).attemptStatus, 'AUTO_SUBMITTED_VIOLATION');
  pass('Quiz withholds answers and automatically submits on the third tab switch');
};
