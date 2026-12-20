const assert = require('node:assert/strict');

module.exports = async (page, url) => {
  const requests = [];
  const interview = {
    id: 'interview-1',
    studentName: 'Asha Patil',
    batchName: 'Morning cohort',
    status: 'SCHEDULED',
    interviewType: 'TECHNICAL',
    scheduledAt: '2026-12-20T03:12:00Z',
  };
  await page.route('**/api/trainer/mock-interviews**', async (route) => {
    const req = route.request();
    if (req.method() !== 'GET') return route.fallback();
    const path = new URL(req.url());
    const query = Object.fromEntries(path.searchParams.entries());
    let data;
    if (path.pathname.endsWith('/interview-1')) data = interview;
    else if (path.pathname.endsWith('/mock-interviews')) {
      requests.push(query);
      const content = query.status === 'CANCELLED' ? [] : [interview];
      data = { content, totalElements: content.length, totalPages: 1, pageNumber: 0 };
    } else return route.fallback();
    return route.fulfill({
      json: { success: true, data },
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const open = async () => button(/^Filters/).click();
  const form = page.getByRole('form', { name: 'Filter mock interviews' });
  const from = form.getByLabel('Scheduled from', { exact: true });
  const to = form.getByLabel('Scheduled to', { exact: true });
  const batch = form.getByRole('combobox', { name: 'Batch' });
  const checkFit = async (width) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, 'Filters overflow at ' + width + 'px');
    const top = await button('New interview').boundingBox();
    const panel = await form.boundingBox();
    assert.ok(top.y + top.height <= panel.y, 'Filter form should be below the toolbar');
    const clipped = await form.locator('input,select,button').evaluateAll((nodes) =>
      nodes.some((n) => {
        const bounds = n.getBoundingClientRect();
        return bounds.left < -1 || bounds.right > innerWidth + 1;
      }),
    );
    assert.equal(clipped, false, 'Control outside the viewport at ' + width + 'px');
  };
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto(url + '/trainer/work/mock-interviews');
  await button('Open interview').waitFor();
  assert.ok(requests.length > 0);
  const initial = requests.length;
  await open();
  await batch.selectOption('b1');
  await form.getByRole('radio', { name: /Jay Shah/ }).check();
  await batch.selectOption('b2');
  await form.getByRole('radio', { name: /Priya Kumar/ }).waitFor();
  assert.equal(await form.locator('input:checked').count(), 0);
  await batch.selectOption('b1');
  await form.getByRole('radio', { name: /Asha Patil/ }).check();
  await form.getByRole('combobox', { name: 'Interview type', exact: true }).selectOption('TECHNICAL');
  await form.getByRole('combobox', { name: 'Status', exact: true }).selectOption('SCHEDULED');
  await from.fill('2026-12-20T08:42');
  await to.fill('2026-12-20T07:42');
  await form.getByRole('alert').waitFor();
  assert.ok(await button('Apply filters').isDisabled());
  await to.fill('2026-12-20T11:42');
  await form.getByRole('alert').waitFor({ state: 'hidden' });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 960 });
    await page.waitForTimeout(340);
    await checkFit(width);
    if (process.env.INTERVIEW_PREVIEW && [1440, 390].includes(width)) {
      await page.screenshot({ path: '../backend/target/interviews-' + width + '.png', fullPage: true });
    }
  }
  assert.equal(requests.length, initial, 'Editing filters sent a partial search');
  await button('Apply filters').click();
  await button('Open interview').waitFor();
  assert.equal(requests.length, initial + 1);
  const expected = {
    page: '0',
    size: '15',
    batchId: 'b1',
    studentId: 's1',
    interviewType: 'TECHNICAL',
    status: 'SCHEDULED',
    scheduledFrom: '2026-12-20T03:12:00.000Z',
    scheduledTo: '2026-12-20T06:12:00.000Z',
  };
  assert.deepEqual(requests.at(-1), expected);
  await page.setViewportSize({ width: 1366, height: 900 });
  await button('Open interview').click();
  await button(/Mock interviews/).click();
  await button('Open interview').waitFor();
  assert.deepEqual(requests.at(-1), expected, 'Returning to the list lost the applied filters');
  await open();
  assert.equal(await from.inputValue(), '2026-12-20T08:42');
  assert.equal(await to.inputValue(), '2026-12-20T11:42');
  await batch.selectOption('b2');
  await to.fill('');
  await form.getByRole('combobox', { name: 'Status', exact: true }).selectOption('CANCELLED');
  await button('Apply filters').click();
  await page.getByText(/No interviews match these filters/).waitFor();
  assert.equal(requests.at(-1).studentId, undefined);
  assert.equal(requests.at(-1).scheduledTo, undefined);
  assert.equal(requests.at(-1).scheduledFrom, expected.scheduledFrom);
  await button('Clear filters').click();
  await button('Open interview').waitFor();
  assert.deepEqual(requests.at(-1), { page: '0', size: '15' });
  await open();
  await to.fill('2026-12-20T04:15');
  await button('Apply filters').click();
  await button('Open interview').waitFor();
  assert.deepEqual(requests.at(-1), { page: '0', size: '15', scheduledTo: '2026-12-19T22:45:00.000Z' });
  console.log(
    'Interview filters passed: India time, range validation, single request, optional bounds, back, clear and five viewport widths',
  );
};
