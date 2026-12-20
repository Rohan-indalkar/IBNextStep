const assert = require('node:assert/strict');
const fs = require('node:fs');
const { toolsFor, button, instant } = require('./helpers.cjs');
const form = (data, pdf) => {
  const input = new FormData();
  input.append('data', JSON.stringify(data));
  if (pdf) input.append('files', new Blob([pdf], { type: 'application/pdf' }), 'practice.pdf');
  return input;
};
module.exports = async (stack, s) => {
  const { pass, newPage, fits } = toolsFor(stack, s);
  const train = s.trainer.request,
    { page, request, base } = s.student;
  const meta = {
    courseId: s.course.id,
    batchIds: [s.batch.id],
    topic: 'Java',
    skillType: 'TECHNICAL',
    difficultyLevel: 'BEGINNER',
    publishOption: 'SAVE_AS_DRAFT',
  };
  const source = await newPage('PDF');
  await source.setContent(
    '<h1>Interfaces in Java</h1><p>A Java interface represents a contract. Review the example before answering.</p>',
  );
  const pdf = await source.pdf();
  await source.context().close();
  const library = '/trainer/study-materials';
  const material = await train(
    'POST',
    library,
    form({ ...meta, title: 'Java reference', contentType: 'PDF' }, pdf),
  );
  const visible = async () =>
    (await request('GET', '/student/study-materials')).some((row) => row.id === material.id);
  assert.equal(await visible(), false);
  await train('PATCH', library + '/' + material.id + '/publish');
  assert.equal(await visible(), true);
  await page.goto(base + '/work/study-materials');
  await page.getByRole('heading', { name: 'Java reference' }).first().waitFor();
  await page.getByLabel('Format').selectOption('PDF');
  const download = page.waitForEvent('download');
  await button(page, 'practice.pdf').first().click();
  const file = await download;
  assert.equal(file.suggestedFilename(), 'practice.pdf');
  assert.ok(pdf.equals(fs.readFileSync(await file.path())), 'Student file differs from upload');
  await fits(page);
  await train('PATCH', library + '/' + material.id + '/unpublish');
  assert.equal(await visible(), false);
  await train('PATCH', library + '/' + material.id + '/publish');
  s.pdf = pdf;
  s.material = material;
  pass('Study material draft visibility, publish, filter by PDF, exact file download and withdrawal');
  const tasks = '/trainer/assignments';
  const assignment = await train(
    'POST',
    tasks,
    form({
      ...meta,
      title: 'Java practice',
      publishOption: 'PUBLISH_NOW',
      questions: [{ questionText: 'What is a Java interface?' }],
      dueDate: instant(1440),
    }),
  );
  await page.goto(base + '/work/assignments');
  await button(page, 'Pending').click();
  await page.getByRole('link', { name: 'Open assignment' }).first().click();
  await button(page, 'Submit assignment').click();
  await page.getByText('Write an answer or attach a file.').waitFor();
  const answer = 'An interface describes a contract for implementations.';
  await page.getByLabel('What is a Java interface?').fill(answer);
  await page
    .getByLabel('Attachments')
    .setInputFiles({ name: 'answer.pdf', mimeType: 'application/pdf', buffer: pdf });
  page.once('dialog', (d) => d.accept());
  await button(page, 'Submit assignment').click();
  await page.getByText(answer, { exact: true }).waitFor();
  const grading = tasks + '/' + assignment.id + '/submissions/' + s.users.student.id;
  const submission = await train('GET', grading);
  assert.equal(submission.answers[0].textAnswer, answer);
  assert.equal(submission.status, 'SUBMITTED');
  const attachment = submission.answers.flatMap((a) => a.files || [])[0];
  assert.ok(attachment?.fileId);
  const copy = await train('GET', grading + '/files/' + attachment.fileId + '/download');
  assert.ok(pdf.equals(copy), 'Trainer file differs from student upload');
  const feedback = 'Good work. Include a sample implementation.';
  await train('POST', grading + '/feedback', { feedback, rating: 4 });
  await page.reload();
  await page.getByText(feedback, { exact: true }).waitFor();
  assert.equal(await button(page, 'Submit assignment').count(), 0);
  await page.goto(base + '/work/assignments');
  await button(page, 'Submitted').click();
  await page.getByRole('link', { name: 'View submission' }).first().waitFor();
  pass(
    'Assignment, required answer, browser submission with attachment, trainer download, grading and student feedback',
  );
};
