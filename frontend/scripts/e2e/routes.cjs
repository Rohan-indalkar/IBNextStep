const assert = require('node:assert/strict');
const { toolsFor, safe } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass, snap, fits } = toolsFor(stack, s);
  const { navigation } = await import('../../src/components/navigation.js');
  const errors = [];
  const widths = [1366, 390, 320];
  s.routes = [];
  for (const role of ['TRAINER', 'STUDENT', 'HR', 'ADMIN']) {
    const page = s[role.toLowerCase()].page;
    const catalogue = navigation(role);
    const count = errors.length;
    for (const { path } of catalogue) {
      try {
        await page.setViewportSize({ width: 1366, height: 920 });
        await page.goto(stack.origin + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.locator('main').waitFor();
        await page.waitForLoadState('networkidle', { timeout: 20000 });
        assert.equal(new URL(page.url()).pathname, path);
        const text = await page.locator('main').innerText();
        assert.ok(text.trim().length > 12, 'Blank page');
        assert.doesNotMatch(
          text,
          /Something went wrong|Network error|Could not load|Unable to load|No actions available|Unexpected Application Error/i,
        );
        for (const width of widths) {
          if (width !== 1366) await page.setViewportSize({ width, height: 900 });
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
              ),
          );
          try {
            await fits(page);
          } catch (e) {
            const elements = await page.evaluate(() =>
              Array.from(document.querySelectorAll('main *'))
                .filter((el) => el.getBoundingClientRect().right > innerWidth + 2)
                .slice(0, 4)
                .map((el) => el.tagName + '.' + el.className)
                .join(', '),
            );
            throw Error(width + 'px ' + e.message + ' ' + elements);
          }
        }
        s.routes.push(path);
      } catch (e) {
        const message = path + ' ' + safe(e.message).slice(0, 180);
        console.log('FAIL', message);
        errors.push(message);
        await snap(page, 'check-' + path.slice(1).replaceAll('/', '-')).catch(() => {});
      }
    }
    await page.setViewportSize({ width: 1366, height: 920 });
    await page.goto('about:blank');
    if (errors.length === count)
      pass(role + ' ' + catalogue.length + ' navigation pages at ' + widths.join(', ') + 'px');
  }
  if (errors.length) throw Error(errors.length + ' page checks failed');
};
