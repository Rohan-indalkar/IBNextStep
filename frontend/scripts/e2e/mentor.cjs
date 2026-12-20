const assert = require('node:assert/strict');
const { toolsFor, button } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass } = toolsFor(stack, s);
  const { page, base } = s.student;
  await page.goto(base + '/dashboard');
  const history = page.waitForResponse((r) => r.url().endsWith('/ai-mentor/history'));
  await button(page, 'Open IBNextStep AI').click();
  const result = await history;
  assert.equal(result.status(), 200);
  assert.deepEqual((await result.json()).threads, []);
  const question = 'How do I study Java?';
  await page.getByLabel('Ask anything', { exact: true }).fill(question);
  await button(page, 'Send message').click();
  await page
    .getByText(/Reply interrupted|AI mentor is unavailable/i)
    .first()
    .waitFor();
  assert.equal(await page.getByLabel('Ask anything', { exact: true }).inputValue(), question);
  await button(page, 'Close chat').click();
  pass('AI mentor history and retryable offline response with question preserved');
};
