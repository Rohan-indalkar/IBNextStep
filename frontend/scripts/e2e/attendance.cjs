const assert = require('node:assert/strict');
const fs = require('node:fs');
const { toolsFor, date, button } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass, snap, fits } = toolsFor(stack, s);
  const { page, request, base } = s.trainer;
  const day = date(),
    [year, month] = day.split('-');
  const summary = '/trainer/attendance/batches/' + s.batch.id + '/summary/daily?date=' + day;
  const group = page.getByRole('radiogroup', { name: 'Dev Sample' });
  await page.goto(base + '/work/attendance?date=' + day);
  await group.waitFor();
  await button(page, 'Mark remaining present').click();
  await button(page, 'Undo').click();
  assert.equal(await button(page, 'Save attendance').isDisabled(), true);
  await button(page, 'Mark remaining present').click();
  await group.locator('.ABSENT').click();
  await button(page, '1 absent').click();
  assert.equal(await page.locator('.registerRow:visible').count(), 1);
  await button(page, 'Save attendance').click();
  await page.getByText('Saved register', { exact: true }).waitFor();
  const first = await request('GET', summary);
  assert.equal(first.absentCount, 1);
  assert.equal(first.presentCount, 1);
  await group.locator('.LATE').click();
  await page.getByLabel('Reason for correction').fill('Late arrival confirmed');
  await button(page, 'Save corrections').click();
  await page.getByText('Saved register', { exact: true }).waitFor();
  await page.reload();
  await group.waitFor();
  assert.equal(await group.locator('input:checked').inputValue(), 'LATE');
  const second = await request('GET', summary);
  assert.equal(second.lateCount, 1);
  assert.equal(second.absentCount, 0);
  await snap(page, 'register');
  pass('Trainer attendance in browser, undo, filtered save, correction, reload and totals');
  const student = s.student.page;
  const monthly = await s.student.request(
    'GET',
    '/student/attendance/monthly?year=' + year + '&month=' + month,
  );
  assert.equal(monthly.totalDays, 1);
  assert.equal(monthly.presentCount, 1);
  assert.equal(monthly.attendancePercentage, 100);
  await student.goto(s.student.base + '/work/attendance');
  await student.getByLabel('Attendance month').fill(day.slice(0, 7));
  await student.getByText('100% attendance', { exact: true }).waitFor();
  const report = student.waitForEvent('download', { timeout: 30000 });
  await button(student, 'Monthly report').click();
  const file = await report;
  assert.match(file.suggestedFilename(), /\.xlsx$/);
  assert.equal(
    fs
      .readFileSync(await file.path())
      .subarray(0, 2)
      .toString(),
    'PK',
  );
  await student.setViewportSize({ width: 390, height: 844 });
  await fits(student);
  await snap(student, 'student-attendance-mobile');
  await student.setViewportSize({ width: 1366, height: 920 });
  pass('Student attendance calendar, monthly percentage, mobile layout and spreadsheet download');
};
