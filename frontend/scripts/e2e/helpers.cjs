const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const path = require('node:path');

const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const date = (days = 0) => new Date(Date.now() + 86400000 * days).toISOString().slice(0, 10);
const instant = (minutes = 0) => new Date(Date.now() + minutes * 60000).toISOString();
const password = () => randomBytes(12).toString('hex') + 'a2!A';
const one = (value, message) => {
  assert.ok(value, message);
  return value;
};
const items = (value) => (Array.isArray(value) ? value : value.content);
const safe = (value) =>
  String(value)
    .replace(/eyJ[\w.-]{30,}/g, '[token]')
    .replace(/(fill\().*/g, '$1[redacted])');

function toolsFor(stack, state) {
  const { api, origin, browser, out } = stack;
  state.pages ??= {};
  state.issues ??= [];
  state.calls ??= new Set();
  state.websockets ??= [];
  state.checks ??= [];
  function pass(name) {
    console.log('PASS', name);
    state.checks.push(name);
  }
  function client(token) {
    return async function request(method, route, body, expected) {
      assert.ok(route.startsWith('/') && !route.startsWith('//'));
      const form = body instanceof FormData;
      const res = await fetch(api + '/api' + route, {
        method,
        headers: {
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body && !form ? { 'Content-Type': 'application/json' } : {}),
        },
        body: form ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
        redirect: 'error',
      });
      const label = method + ' ' + route.split('?')[0];
      state.calls.add(label);
      const json = res.headers.get('content-type')?.includes('json');
      const result = json ? await res.json() : Buffer.from(await res.arrayBuffer());
      if (expected !== undefined) {
        assert.ok(
          [expected].flat().includes(res.status),
          label + ' expected ' + expected + ' got ' + res.status,
        );
        return result;
      }
      if (!res.ok || result?.success === false)
        throw Error(label + ' ' + res.status + ' ' + safe(result?.message || ''));
      return json && Object.hasOwn(result, 'data') ? result.data : result;
    };
  }
  async function newPage(role, width = 1366) {
    const context = await browser.newContext({
      viewport: { width, height: 920 },
      timezoneId: 'Asia/Kolkata',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if ([origin, api].includes(url.origin) || ['blob:', 'data:'].includes(url.protocol))
        return route.continue();
      if (url.origin !== 'https://fonts.googleapis.com')
        state.issues.push(role + ' external request to ' + url.origin);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(40000);
    page.on('pageerror', (error) => state.issues.push(role + ' page error ' + safe(error.message)));
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin !== api && url.origin !== origin) return;
      const label = response.request().method() + ' ' + url.pathname.replace(/^\/api\//, '/');
      if (url.origin === api) state.calls.add(label);
      if (response.status() >= 400) state.issues.push(role + ' ' + response.status() + ' ' + label);
    });
    page.on('websocket', (ws) =>
      ws.on('framereceived', (frame) => {
        const command = frame.payload.toString().split('\n')[0];
        if (['CONNECTED', 'MESSAGE', 'ERROR'].includes(command))
          state.websockets.push(role + ' ' + command);
      }),
    );
    return page;
  }
  async function signIn(role, email, initial, first = true) {
    const page = await newPage(role);
    state.pages[role] = page;
    const base = origin + '/' + role.toLowerCase();
    await page.goto(origin + '/login');
    await page.locator('#email').fill(email);
    await page.locator('#password').fill(initial);
    await button(page, 'Login').click();
    const current = first ? password() : initial;
    if (first) {
      await page.waitForURL(base + '/settings');
      await page.locator('#currentPassword').fill(initial);
      await page.locator('#newPassword').fill(current);
      await page.locator('#confirmPassword').fill(current);
      await button(page, 'Update Password').click();
      await page.waitForFunction(() => localStorage.getItem('ibns_must_change_password') === 'false');
      await page.goto(base + '/dashboard');
    }
    await page.waitForURL(base + '/dashboard');
    await page.locator('main h1').first().waitFor();
    const token = await page.evaluate(() => localStorage.getItem('ibns_token'));
    assert.ok(token);
    const request = client(token);
    const profile = await request('GET', '/profile');
    assert.equal(profile.email, email);
    assert.equal(profile.role, role);
    pass(role + ' browser login' + (first ? ', first password change' : '') + ' and profile');
    return { email, password: current, request, page, base, role };
  }
  const snap = async (page, label) =>
    page.screenshot({ path: path.join(out, label + '.png'), fullPage: true });
  async function fits(page) {
    // A viewport change can briefly leave the previous desktop layout during React reflow.
    await page
      .waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1, undefined, {
        timeout: 3000,
      })
      .catch(() => {});
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, new URL(page.url()).pathname + ' overflows by ' + overflow + 'px');
  }
  return { signIn, pass, client, newPage, snap, fits };
}
module.exports = { toolsFor, button, date, instant, password, one, items, safe };
