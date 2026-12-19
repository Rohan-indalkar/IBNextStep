const assert = require('node:assert/strict');
module.exports = async (page, url) => {
  let saved;
  await page.route('**/api/**', (r) => {
    const u = new URL(r.request().url()),
      path = u.pathname.slice(5);
    const date = u.searchParams.get('year') + '-' + u.searchParams.get('month') + '-03';
    const mocks = {
      'student/attendance/monthly': {
        records: [{ date, status: 'PRESENT' }],
        totalDays: 1,
        attendancePercentage: 100,
        presentCount: 1,
        lateCount: 0,
        absentCount: 0,
      },
      'student/results/progress': {
        attendancePercentage: 80,
        avgQuizPercentage: 90,
        avgCodingPercentage: 70,
      },
      'student/assignments': [
        {
          title: 'Review streams',
          assignmentId: 'a',
          dueDate: new Date(Date.now() + 86400000).toISOString(),
        },
      ],
      'student/assessments': [],
      'hr/applications': {
        totalPages: 1,
        content: [
          {
            id: 'a',
            studentName: 'Test candidate',
            status: 'APPLIED',
            placementTitle: 'Java',
            companyName: 'Workshop',
          },
        ],
      },
      'hr/applications/a/coverage': { matched: ['Java'], requirements: ['Java', 'SQL'] },
      'student/results': [
        {
          quizId: 'q',
          id: 'r',
          totalMarks: 10,
          obtainedMarks: 8,
          passed: true,
          correctAnswers: 8,
          wrongAnswers: 2,
        },
      ],
      'student/quizzes': [{ id: 'q', title: 'Java basics' }],
      'student/study-materials': [
        {
          title: 'Algorithms',
          courseName: 'Java',
          id: 'm',
          files: [{ fileId: 'f', fileName: 'VeryLongName'.repeat(8) + '.pdf' }],
        },
      ],
      'trainer/batches/stats': { myBatches: 1, activeBatches: 1, totalStudents: 2 },
      'trainer/batches/mine': [{ id: 'b', name: 'Group A', studentCount: 2 }],
      'trainer/attendance/batches/b/students': [
        { studentId: '1', firstName: 'A' },
        { studentId: '2', firstName: 'B' },
      ],
    };
    if (path === 'trainer/attendance/mark') saved = r.request().postDataJSON();
    else if (!mocks[path]) return r.fallback();
    return r.fulfill({
      json: { success: true, data: mocks[path] || {} },
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  });
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 840 });
    for (const [route, label] of Object.entries({
      results: '8 / 10 marks',
      attendance: '100% attendance',
      'study-materials': 'Algorithms',
      quizzes: 'Completed',
    })) {
      await page.goto(url + '/student/work/' + route);
      await page.getByText(label, { exact: true }).first().waitFor();
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        route + ' overflow',
      );
    }
    await page.goto(url + '/student/dashboard');
    await page.getByText('Review streams', { exact: false }).first().waitFor();
    await page.getByText('80 / 100', { exact: true }).first().waitFor();
    await page.goto(url + '/hr/work/applications');
    await page.getByRole('button', { name: 'Compare', exact: true }).first().click();
    await page.getByText('Check resume keywords').first().click();
    await page.getByText(/1 of 2 job keywords/).waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'pipeline overflow',
    );
    await page.goto(url + '/trainer/dashboard');
    await page.locator('a.metricBar').first().click();
    await page.locator('.registerRow').first().waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'register overflow',
    );
    await page.locator('.rollChoices .LATE').first().click();
    await page.getByText('Undo', { exact: true }).click();
    assert.equal(await page.locator('.register input:checked').count(), 0);
    await page.locator('.rollChoices .ABSENT').first().click();
    await page.getByText('Mark remaining present').click();
    saved = null;
    await page.getByText('Save attendance', { exact: true }).first().click();
    await page.getByText('Attendance saved', { exact: true }).first().waitFor();
    assert.deepEqual(
      saved.entries.map((e) => e.status),
      ['ABSENT', 'PRESENT'],
    );
    console.log('Learning screens and attendance passed at', width);
  }
};
