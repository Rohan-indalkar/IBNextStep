const assert = require('node:assert/strict');
module.exports = async (page, url) => {
  const groups = {
    student: 'courses achievements certificates evaluations mock-interviews placements interviews applications readiness',
    trainer: 'courses students progress batches quizzes study-materials attendance-history readiness',
    hr: 'placements interviews selected offers joining readiness',
    admin: 'certificates comparison outcomes system',
  };
  let checked = 0;
  for (const [role, pages] of Object.entries(groups)) {
    for (const group of pages.split(' ')) {
      const route = '/' + role + '/work/' + group;
      await page.goto(url + route);
      await page.locator('main h1').first().waitFor();
      assert.equal(new URL(page.url()).pathname, route);
      for (const width of [360, 1366]) {
        await page.setViewportSize({ width, height: 820 });
        await page.waitForTimeout(350);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, route + ' overflow of ' + overflow + 'px at ' + width);
        checked++;
      }
      if (role === 'trainer' && group === 'quizzes') {
        await page.getByRole('button', { name: 'Create quiz', exact: true }).click();
        await page.getByRole('button', { name: 'Write questions' }).waitFor();
        await page.getByRole('button', { name: 'Generate with AI' }).click();
        await page.locator('input[name=questionTypes]').first().waitFor();
      }
    }
  }
  console.log('Role screens and quiz modes passed · ' + checked + ' layout checks');
};
