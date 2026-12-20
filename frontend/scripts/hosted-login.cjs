// Exercise the production-only readiness path with a local copy of dist.
// Every HTTP request is fulfilled by the test or blocked. No credentials leave Chrome.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const site = 'https://ibnextstep.vercel.app';
const api = 'https://ibnextstep.onrender.com';
const dist = path.resolve(__dirname, '../dist');

async function simulate(browser, recover) {
  const page = await browser.newPage({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 850 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  const probes = [];
  const submissions = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    // Advance only the readiness clock so this test does not take three minutes.
    const realNow = Date.now;
    const later = window.setTimeout.bind(window);
    window.elapsed = 0;
    Date.now = () => realNow() + window.elapsed;
    window.setTimeout = (fn, delay, ...args) => {
      if (delay === 3500) {
        window.elapsed += delay;
        return later(fn, 0, ...args);
      }
      return later(fn, delay, ...args);
    };
  });
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (![site, api].includes(url.origin)) return route.abort();
    if (url.pathname === '/api/health' && req.method() === 'GET') {
      probes.push(url.origin);
      await gate;
      const elapsed = await page.evaluate(() => {
        window.elapsed += 10900;
        return window.elapsed;
      });
      const up = recover && elapsed >= 125000;
      return route.fulfill({
        status: up ? 200 : 503,
        headers: { 'access-control-allow-origin': '*' },
        json: { data: { app: up ? 'UP' : 'DOWN', mysql: 'UP' } },
      });
    }
    if (req.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'content-type',
          'access-control-allow-methods': 'POST',
        },
      });
    if (url.pathname === '/api/auth/login' && req.method() === 'POST') {
      submissions.push(url.origin);
      return route.fulfill({
        status: 400,
        headers: { 'access-control-allow-origin': '*' },
        json: { message: 'Synthetic sign-in response' },
      });
    }
    if (url.origin === site && req.method() === 'GET' && !url.pathname.startsWith('/api/')) {
      const file = path.resolve(dist, url.pathname === '/login' ? 'index.html' : '.' + url.pathname);
      if (file.startsWith(dist + path.sep)) return route.fulfill({ path: file });
    }
    return route.abort();
  });
  try {
    await page.goto(site + '/login', { waitUntil: 'domcontentloaded' });
    await page.locator('#email').fill('test@example.test');
    await page.locator('#password').fill('synthetic-input');
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await page.getByText(/server is waking up/i).waitFor({ timeout: 6000 });
    assert.equal(probes.length, 1, 'The sign-in form must share the existing wake-up request');
    assert.equal(submissions.length, 0);
    release();
    await page
      .getByText(recover ? /Synthetic sign-in response/ : /too long to start/)
      .first()
      .waitFor({ timeout: 20000 });
    assert.ok(probes.length > 1 && probes.every((host, i) => host === (i % 2 ? site : api)));
    assert.deepEqual(submissions, recover ? [probes.at(-1)] : []);
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      recover
        ? 'Cold start beyond two minutes followed by exactly one sign-in'
        : 'Readiness timeout without sending credentials',
    );
  } finally {
    release();
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
  try {
    await simulate(browser, true);
    await simulate(browser, false);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
