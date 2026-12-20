const assert = require('node:assert/strict');
const { button, toolsFor } = require('./helpers.cjs');

module.exports = async (stack, s) => {
  const { pass, newPage, fits, snap } = toolsFor(stack, s);
  const { navigation } = await import('../../src/components/navigation.js');
  const { page } = s.admin;
  const route = navigation('ADMIN').find((link) => link.path.endsWith('/certificates'));
  await page.goto(stack.origin + route.path);
  await page.getByRole('combobox', { name: 'Batch', exact: true }).selectOption(s.batch.id);
  await page.locator('select[name="student"]').selectOption(s.users.student.id);
  await page.getByRole('checkbox', { name: /verified course completion/ }).check();
  page.once('dialog', (d) => d.accept());
  await button(page, 'Issue certificate').click();
  const card = page.locator('article.flowCard').filter({ hasText: 'Asha Sample' });
  await card.getByText('Valid', { exact: true }).waitFor();
  const code = await card.locator('code').innerText();
  const records = () => s.student.request('GET', '/student/certificates');
  assert.ok((await records()).some((row) => row.code === code && !row.revokedAt));

  const visitor = await newPage('VISITOR', 320);
  await visitor.goto(stack.origin + '/verify');
  await visitor.getByRole('textbox', { name: 'Certificate code' }).fill(code);
  await button(visitor, 'Verify certificate').click();
  await visitor.getByRole('heading', { name: 'Asha Sample' }).waitFor();
  await visitor.getByText(/^Valid$/i).waitFor();
  await fits(visitor);
  await snap(visitor, 'verified-mobile');
  page.once('dialog', (d) => d.accept());
  await button(card, 'Revoke').click();
  await card.getByText('Revoked', { exact: true }).waitFor();
  await visitor.reload();
  await visitor.getByText(/^Revoked$/i).waitFor();
  assert.ok((await records()).some((row) => row.code === code && row.revokedAt));
  await visitor.context().close();
  await page.goto('about:blank');
  pass('Admin issue and revoke, student certificate history and public phone verification');
};
