const assert = require('node:assert/strict');
const fs = require('node:fs');
const { toolsFor, button } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass } = toolsFor(stack, s);
  const { page: student, request, base } = s.student;
  const { page: trainer } = s.trainer;
  await student.goto(base + '/work/resume');
  await student.getByText('No resume uploaded yet.').waitFor();
  const expected = s.issues.indexOf('STUDENT 404 GET /student/resume');
  if (expected >= 0) s.issues.splice(expected, 1);
  for (const [i, status] of ['NEEDS_CHANGES', 'APPROVED'].entries()) {
    const name = 'resume-v' + (i + 1) + '.pdf';
    await student
      .getByLabel('Resume PDF')
      .setInputFiles({ name, mimeType: 'application/pdf', buffer: s.pdf });
    await button(student, 'Upload PDF').click();
    await student.getByRole('heading', { name }).waitFor();
    await trainer.goto(s.trainer.base + '/work/resumes?item=' + s.users.student.id);
    const download = trainer.waitForEvent('download');
    await button(trainer, 'Download resume').click();
    const file = await download;
    assert.equal(file.suggestedFilename(), name);
    assert.ok(s.pdf.equals(fs.readFileSync(await file.path())));
    const note = i ? 'Examples are now clear.' : 'Please include project examples.';
    await trainer
      .getByRole('spinbutton')
      .first()
      .fill(i ? '92' : '60');
    await trainer.getByLabel('Feedback', { exact: true }).fill(note);
    await trainer.getByRole('combobox', { name: 'Decision' }).selectOption(status);
    trainer.once('dialog', (d) => d.accept());
    const review = trainer.waitForResponse(
      (r) => r.url().endsWith('/resume/review') && r.request().method() === 'POST',
    );
    await button(trainer, 'Send feedback').click();
    assert.equal((await review).status(), 200);
    await student.reload();
    await student.getByText(note, { exact: true }).first().waitFor();
    const record = await request('GET', '/student/resume');
    assert.equal(record.currentStatus, status);
    assert.equal(record.versions.length, i + 1);
  }
  await student.getByRole('heading', { name: 'Version history' }).waitFor();
  pass('Resume upload, trainer file download, changes requested, second version, approval and history');
};
