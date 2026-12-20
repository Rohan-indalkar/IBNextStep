// The camera fixture lives only in a disposable browser context on the loopback test build.
// No API responses or code execution results are intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { button, toolsFor } = require('./helpers.cjs');
module.exports = async (stack, s) => {
  const { pass, snap } = toolsFor(stack, s);
  const req = s.trainer.request;
  const id = s.codingId;
  await s.student.page.goto('about:blank');
  const draft = await req('POST', '/trainer/assessments/' + id + '/duplicate');
  await req('POST', '/trainer/assessments/' + draft.id + '/publish');
  const page = await s.student.page.context().newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.setDefaultTimeout(40000);
  try {
    const site = s.student.base + '/work/assessments';
    await page.setViewportSize({ width: 390, height: 850 });
    await page.addInitScript(() => {
      if (location.hostname !== '127.0.0.1' || location.pathname !== '/student/work/assessments') return;
      Object.defineProperty(navigator, 'userAgentData', { value: { mobile: innerWidth < 700 } });
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        setInterval(() => ctx.fillRect(0, 0, 200, 200), 100);
        return canvas.captureStream(10);
      };
    });
    await page.goto(site);
    const tile = page.locator('article.examTile').filter({ hasText: draft.title }).first();
    const mobile = button(tile, 'Laptop or desktop required');
    await mobile.waitFor();
    assert.equal(await mobile.isDisabled(), true);
    await page.setViewportSize({ width: 1366, height: 925 });
    await page.reload();
    await button(tile, 'Start assessment').waitFor();
    const file = fs
      .readdirSync(path.join(stack.out, 'dist', 'assets'))
      .find((f) => /^vision_bundle-.*\.js$/.test(f));
    assert.ok(file);
    await page.evaluate(async (name) => {
      const vision = await import('/assets/' + name);
      const Face =
        vision.FaceDetector || Object.values(vision).find((x) => x?.prototype?.detectForVideo);
      const detect = Face.prototype.detectForVideo;
      Face.prototype.detectForVideo = function (...args) {
        const result = detect.apply(this, args);
        return window.simulatedPresence ? { detections: [{}] } : result;
      };
    }, file);
    await button(tile, 'Start assessment').click();
    await button(page, 'Enable camera').click();
    await page.getByText('Face out of view').waitFor();
    await page.evaluate(() => {
      window.simulatedPresence = true;
    });
    await button(page, 'Enter fullscreen and start').click();
    const editor = page.locator('.monaco-editor').first();
    await editor.waitFor();
    const camera = await page.locator('.guardBar video').boundingBox();
    const heading = await page.getByRole('heading', { name: /Question 1 of 1/ }).boundingBox();
    assert.ok(camera.y + camera.height <= heading.y, 'Camera overlaps question heading');
    await page.evaluate(() => {
      window.simulatedPresence = false;
    });
    await page.getByText(/Editing paused/).waitFor();
    await page.evaluate(() => {
      window.simulatedPresence = true;
    });
    await page.getByText(/Editing paused/).waitFor({ state: 'hidden' });
    pass(
      'Mobile start blocked, blank camera detected, simulated presence, fullscreen, editing pause and recovery',
    );
    if (process.env.E2E_PISTON !== 'skip') {
      const source =
        'class Rohan { public static void main(String args[]) { System.out.println("Hello, World!"); } }';
      await editor
        .locator('.view-lines')
        .first()
        .click({ position: { x: 10, y: 8 } });
      await page.keyboard.insertText(source.replace(');', ')'));
      await page.getByText('Draft saved', { exact: true }).waitFor();
      await button(page, 'Run code').click();
      const output = page.locator('.runOutput');
      await output.getByRole('heading', { name: 'Compilation error' }).waitFor();
      assert.match(await output.locator('.caseOutput pre').first().innerText(), /error:/);
      await editor
        .locator('.view-lines')
        .first()
        .click({ position: { x: 10, y: 8 } });
      await page.keyboard.press('Control+a');
      await page.keyboard.insertText(source);
      await page.getByText('Draft saved', { exact: true }).waitFor();
      const response = page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().endsWith('/run'),
      );
      await button(page, 'Run code').click();
      const run = await response;
      assert.equal(run.status(), 200);
      assert.equal((await run.json()).data.results[0].actualOutput.trim(), 'Hello, World!');
      await output.getByRole('heading', { name: 'All public tests passed' }).waitFor();
      const actual = output.locator('.caseOutput pre').first();
      assert.equal((await actual.innerText()).trim(), 'Hello, World!');
      await page.waitForFunction(() => {
        const box = document.querySelector('.runOutput pre')?.getBoundingClientRect();
        return box && box.bottom <= innerHeight && box.top >= 0;
      });
      await snap(page, 'java-run');
      page.once('dialog', (d) => d.accept());
      const submit = page.waitForResponse(
        (r) => r.request().method() === 'POST' && r.url().endsWith('/submit'),
      );
      await button(page, 'Submit solution').click();
      assert.equal((await (await submit).json()).data.marksAwarded, 10);
      pass('Monaco editor, draft autosave, real Java output in the browser and graded solution');
    }
    page.once('dialog', (d) => d.accept());
    await button(page, 'Finish assessment').click();
    await page.getByRole('heading', { name: 'Assessment completed' }).waitFor();
    await button(page, 'All assessments').click();
    await tile.getByText('Assessment submitted', { exact: true }).waitFor();
    assert.deepEqual(problems, []);
    pass('Finish assessment in fullscreen and return to completed list');
  } catch (e) {
    await snap(page, 'editor-failure').catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
};
