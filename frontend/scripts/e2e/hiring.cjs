const assert = require('node:assert/strict');
const fs = require('node:fs');
const { toolsFor, button, date, instant } = require('./helpers.cjs');
async function confirm(page, text, path) {
  const response = page.waitForResponse(
    (r) =>
      r.request().method() !== 'GET' && r.request().method() !== 'OPTIONS' && r.url().includes(path),
  );
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, text).click();
  const result = await response;
  assert.ok(result.ok(), text + ' returned ' + result.status());
  return (await result.json()).data;
}

module.exports = async (stack, s) => {
  const { pass, fits, snap } = toolsFor(stack, s);
  const { request: req, page, base } = s.hr;
  const student = s.student.page,
    request = s.student.request;
  const company = await req('POST', '/hr/companies', {
    name: 'Test Engineering',
    industry: 'Education',
    location: 'Pune',
  });
  const drive = await req('POST', '/hr/placements', {
    companyId: company.id,
    title: 'Junior Java developer',
    type: 'CAMPUS',
    applicationDeadline: instant(1440),
    packageLpa: 6,
  });
  const job = '/hr/placements/' + drive.id;
  await req('PATCH', job + '/publish', undefined, 400);
  const input = new FormData();
  input.append('file', new Blob([s.pdf], { type: 'application/pdf' }), 'job.pdf');
  await req('POST', job + '/pdf', input);
  await req('PATCH', job + '/publish');
  await student.goto(s.student.base + '/work/placements?item=' + drive.id);
  const role = '/student/placements/' + drive.id;
  const brochure = student.waitForEvent('download');
  await button(student, 'Brochure').click();
  assert.ok(s.pdf.equals(fs.readFileSync(await (await brochure).path())));
  const applied = await confirm(student, 'Apply now', role + '/apply');
  const id = applied.id;
  assert.equal(applied.status, 'APPLIED');
  await request('POST', role + '/apply', undefined, 400);
  await student.getByRole('link', { name: 'Track application' }).waitFor();
  pass(
    'HR company, brochure requirement, published drive, PDF delivery, browser application and duplicate refusal',
  );
  const candidate = '/hr/applications/' + id;
  await page.goto(base + '/work/applications?item=' + id);
  await confirm(page, 'Shortlist', candidate + '/shortlist');
  await page.getByLabel('Interview type', { exact: true }).fill('Technical');
  const when = date(2);
  await page.getByLabel('Local date and time').fill(when + 'T14:30');
  await page.getByLabel('Venue', { exact: true }).fill('Room 7');
  await confirm(page, 'Schedule interview', candidate + '/interview-rounds');
  const slots = await req(
    'GET',
    '/hiring/interviews?from=' + when + 'T00:00:00Z&to=' + when + 'T23:59:59Z',
  );
  assert.ok(
    slots.some((r) => r.id === id && Date.parse(r.scheduledAt) === Date.parse(when + 'T09:00:00Z')),
  );
  await page.getByRole('combobox', { name: 'Decision' }).selectOption('QUALIFIED');
  await page.getByLabel('Feedback or reason').fill('Clear problem solving');
  await confirm(page, 'Save decision', candidate + '/interview-rounds/1/result');
  await confirm(page, 'Select candidate', candidate + '/select');
  assert.equal((await req('GET', candidate)).status, 'SELECTED');
  pass(
    'HR browser shortlist, interview schedule, calendar time conversion, qualification and selection',
  );
  const offer = '/hiring/' + id;
  await page.goto(base + '/work/offers?item=' + id);
  await page.getByText('Release offer letter', { exact: true }).click();
  await page
    .locator('input[name=file]')
    .setInputFiles({ name: 'offer.pdf', buffer: s.pdf, mimeType: 'application/pdf' });
  await confirm(page, 'Send letter', offer + '/letter');
  await student.goto(s.student.base + '/work/applications?item=' + id);
  const download = student.waitForEvent('download');
  await button(student, 'Download offer letter').click();
  assert.ok(s.pdf.equals(fs.readFileSync(await (await download).path())));
  await confirm(student, 'Accept offer', offer + '/response');
  await request('POST', offer + '/response?decision=DECLINED', undefined, 400);
  const [record] = await req('GET', '/hiring/outcomes?view=joining&item=' + id);
  assert.equal(record.offerResponse, 'ACCEPTED');
  await req('PUT', '/readiness/applications/' + id + '/outcome', {
    offeredAt: record.offeredAt,
    joinedAt: instant(),
  });
  await student.reload();
  await student.getByText('Joined', { exact: true }).first().waitFor();
  const totals = await req('GET', '/hiring/metrics');
  for (const metric of ['applications', 'accepted', 'joined', 'offered', 'selected'])
    assert.equal(totals[metric], 1, metric);
  const dashboard = await s.admin.request('GET', '/hiring/outcomes?item=' + id);
  assert.ok(dashboard[0].joinedAt);
  await req('PATCH', job + '/close');
  await fits(student);
  await snap(student, 'joined');
  s.offerId = id;
  pass(
    'HR offer file, student acceptance, duplicate decision refusal, joining, admin analytics and drive closure',
  );
};
