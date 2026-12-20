if(process.env.GITHUB_ACTIONS){
  process.on('uncaughtExceptionMonitor',err=>{
    const detail=String(err.stack||err).slice(0,1100).replaceAll('%','%25').replaceAll('\n','%0A').replaceAll('\r','%0D');
    console.error('::error::'+detail);
  })
}
const { chromium } = require('playwright-core'),
  fs = require('fs'),
  http = require('http'),
  path = require('path');
const server = http.createServer((req, res) => {
  const file = path.resolve('dist', '.' + req.url);
  if (file !== path.resolve('dist') && !file.startsWith(path.resolve('dist') + path.sep))
    return res.end();
  res.setHeader(
    'Content-Type',
    { '.wasm':'application/wasm','.tflite':'application/octet-stream', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(file)] ||
      'text/html',
  );
  res.end(fs.readFileSync(fs.existsSync(file) && fs.statSync(file).isFile() ? file : 'dist/index.html'));
});
server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: process.env.GITHUB_ACTIONS && process.env.ASSESSMENTS ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [],
  });
  try {
    let n = 0;
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      ...(process.env.INTERVIEWS ? { timezoneId: 'Asia/Kolkata' } : {}),
    });
    page.on('pageerror', (e) => ((process.exitCode = 1), console.log('ERROR', page.url(), e.message)));
    await page.routeWebSocket('**/ws/live',ws=>ws.close());
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.origin === url && !u.pathname.startsWith('/api/')) return r.continue();
      if (!u.pathname.startsWith('/api/')) return r.abort();
      if (r.request().method() === 'OPTIONS')
        return r.fulfill({
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,PATCH',
            'Access-Control-Allow-Headers': 'authorization,content-type',
          },
        });
      if (u.pathname.endsWith('/ai-mentor/chat')) {
        const body = r.request().postDataJSON();
        if (body.question !== 'Explain Java' || !body.records || !r.request().headers().authorization)
          throw Error('Unexpected mentor request');
        const fence = String.fromCharCode(96).repeat(3);
        return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/x-ndjson'},
          body: [{status:'Thinking'}, {delta:'**Example**\n'+fence+'java\n'}, {delta:'int number = 5;\n'+fence}, {done:'chat1'}]
            .map(e=>JSON.stringify(e)).join('\n')+'\n'});
      }
      if (u.pathname.endsWith('/ai-mentor/history'))
        return r.fulfill({json:{threads:[]},headers:{'Access-Control-Allow-Origin':'*'}});
      const row = {
        id: 'test',
        name: 'Test',
        title: 'Technical preparation',
        status: 'PENDING',
        message: 'Test notification',
        studentId: 'id',
        studentName: 'Tester',
        email: 'test@example.test',
      };
      let data = { content: [row], totalPages: 1, pageNumber: 0, totalElements: 1 };
      if (/dashboard|stats|analytics/.test(u.pathname))
        data = { upcomingInterviews: [], nextUpcomingInterviews: [], totalStudents: 2 };
      if (/resume$/.test(u.pathname))
        data = {
          versions: [{ versionNumber: 1, fileName: 'Test.pdf', aiAnalysis: { overallScore: 75 } }],
        };
      if (/resumes$|mine$|student\/assignments/.test(u.pathname)) data = [row];
      if (u.pathname.endsWith('/auth/login')) data = { otpRequired: true };
      if (u.pathname.endsWith('/auth/verify-login-otp'))
        data = { token: 'test-only', role: 'STUDENT', email: 'test@example.test' };
      if (u.pathname.includes('/trainer/student-evaluations/batch/'))
        data = {
          students: u.pathname.endsWith('/b1')
            ? [
                { studentId: 's1', studentName: 'Asha Patil', email: 'asha@example.test' },
                { studentId: 's2', studentName: 'Jay Shah', email: 'jay@example.test' },
              ]
            : [{ studentId: 's3', studentName: 'Priya Kumar' }],
        };
      if (u.pathname.endsWith('/trainer/courses'))
        data = [
          { id: 'c1', name: 'Java programming' },
          { id: 'c2', name: 'Python programming' },
        ];
      if (u.pathname.endsWith('/trainer/batches/mine'))
        data = [
          { id: 'b1', name: 'Morning cohort', courseId: 'c1' },
          { id: 'b2', name: 'Evening cohort', courseId: 'c2' },
        ];
      if (u.pathname.endsWith('/student/quizzes'))
        data = [
          { ...row, questionCount: 2, durationMinutes: 10, passingPercentage: 60, status: 'PUBLISHED' },
        ];
      if (u.pathname.endsWith('/student/quizzes/test/start'))
        data = [
          {
            assignmentId: 'a',
            questionText: 'Select the number',
            type: 'MCQ',
            options: ['Two', 'Three'],
          },
          {
            assignmentId: 'b',
            questionText: 'Select multiple numbers',
            type: 'MULTIPLE_SELECT',
            options: ['Four', 'Five'],
          },
        ];
      if (/profile$/.test(u.pathname))
        data = { firstName: 'Test', lastName: 'User', email: 'test@example.test' };
      return r.fulfill({
        json: { success: true, data },
        headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
      });
    });
    await page.addInitScript(() => {
      const role = location.pathname.split('/')[1].toUpperCase();
      if (['ADMIN', 'STUDENT', 'TRAINER', 'HR'].includes(role)) {
        localStorage.ibns_token = 'test-only';
        localStorage.ibns_email = 'test@example.test';
        localStorage.ibns_role = role;
      } else localStorage.clear();
    });
    if(process.env.INTERVIEWS){
      page.setDefaultTimeout(15000);
      await require('./interview-check.cjs')(page,url);
      return;
    }
    if(process.env.WORKFLOWS){
      page.setDefaultTimeout(15000);
      await require('./workflow-check.cjs')(page,url);
      return;
    }
    if(process.env.LEARNING){
      page.setDefaultTimeout(9000);
      await require('./learning-check.cjs')(page,url);
      return;
    }
    if(process.env.ASSESSMENTS){
      page.setDefaultTimeout(8000);
      await require('./assessment-check.cjs')(page,url);
      return;
    }
    if(!process.env.FOCUSED) for (const route of [
      '',
      'login',
      'verify',
      'health',
      'student/dashboard',
      'student/work/resume',
      'student/work/assignments',
      'student/work/notifications',
      'student/settings',
      'student/profile',
      'trainer/dashboard',
      'trainer/work/resumes',
      'trainer/work/student-evaluations',
      'trainer/work/assignments',
      'hr/dashboard',
      'hr/work/companies',
      'admin/dashboard',
      'admin/students',
      'admin/batches',
      'admin/placement-analytics',
      'admin/work/readiness',
    ]) {
      await page.goto(url + '/' + route);
      if (route === 'verify') await page.getByRole('textbox', { name: 'Certificate code' }).waitFor();
      // A lazy route can still show the text-free skeleton after page load.
      await page.waitForFunction(
        () => !document.querySelector('#root .skeleton') && document.body.innerText.trim().length >= 8,
        undefined,
        { timeout: 20000 },
      );
      for (const width of [320, 375, 430, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        // Wait for the 200ms sidebar transition before measuring overflow.
        await page.waitForTimeout(300);
        if (width < 768) {
          if (route === '' && !(await page.locator('.install-home svg').isVisible()))
            throw Error('Missing mobile install icon');
          if (route === 'login') {
            const field = await page.locator('#password').boundingBox();
            const toggle = await page.getByLabel('Show password').boundingBox();
            if (Math.abs(field.y + field.height / 2 - toggle.y - toggle.height / 2) > 4)
              throw Error('Password toggle outside field');
          }
          if (route.endsWith('/dashboard') &&
            (await page.locator('.bottomDock a:visible').count() !== 5 ||
             await page.locator('.phoneActions a:visible').count() !== 4))
            throw Error('Missing dashboard shortcuts on ' + route);
          if (route === 'admin/batches' && width === 375) {
            const toggle = page.locator('.recordToggle button').first();
            await toggle.click();
            if (!(await page.locator('.recordExtra').first().isVisible())) throw Error('Hidden batch details');
            await toggle.click();
          }
        }
        const result = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          chars: document.body.innerText.length,
          off: [...document.querySelectorAll('body *')]
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 3)
            .slice(0, 4)
            .map((x) => x.className),
        }));
        if (result.width > width || result.chars < 8 || page.url() !== url + '/' + route) {
          process.exitCode = 1;
          console.log('ISSUE', route, width, page.url(), result);
        }
        n++;
      }
    }
    console.log('checked', n);
    page.setDefaultTimeout(10000);
    await page.goto(url + '/student/dashboard');
    await page.getByLabel('Open IBNextStep AI').click();
    await page.getByLabel('Use my records').check();
    await page.getByLabel('Ask anything').fill('Explain Java');
    await page.getByLabel('Send message').click();
    await page.getByText('Copy code').waitFor();
    await page.getByText('Regenerate').click();
    await page.locator('.mentor-code').nth(1).waitFor();
    await page.getByLabel('Full screen', {exact:true}).click();
    await page.getByLabel('Restore',{exact:true}).click();
    await page.getByLabel('Minimize',{exact:true}).click();
    await page.setViewportSize({width:375,height:660});
    await page.getByLabel('Open IBNextStep AI').click();
    await page.getByLabel('Chat history').click();
    await page.locator('.mentor-row').getByText('Explain Java').waitFor();
    if(await page.locator('.mentor').evaluate(el=>el.scrollWidth>el.clientWidth)) throw Error('Chat overflow');
    await page.getByLabel('New chat',{exact:true}).click();
    await page.getByLabel('Close chat').click();
    await page.goto(url + '/trainer/dashboard');
    await page.locator('.workspace').waitFor();
    if (await page.locator('.mentor-launch').count()) throw Error('Mentor shown to trainer');
    await page.goto(url + '/student/work/quizzes');
    await page.locator('.workspace').waitFor();
    if (await page.locator('.mentor-launch').count()) throw Error('Mentor shown during quiz');
    console.log('Mentor streaming, code, history, mobile and window controls passed');
    page.setDefaultTimeout(5500);
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 540 });
      await page.goto(url + '/admin/batches');
      const trigger = page.locator('.admin-action-trigger').first();
      await trigger.click();
      const panel = page.locator('.admin-action-menu');
      await panel.waitFor();
      const box = await panel.boundingBox();
      if (box.x < 0 || box.x + box.width > width || box.y < 0 || box.y + box.height > 540)
        throw Error('Clipped actions at ' + width);
      await panel.getByText('View', { exact: true }).click({ trial: true });
      await panel.getByText('Edit', { exact: true }).click({ trial: true });
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
    }
    await page.setViewportSize({ width: 1440, height: 850 });
    await page.goto(url + '/trainer/work/assignments');
    await page.locator('.actionBar').getByText('Generate with AI').click();
    await page.getByRole('combobox',{name:/^Course/}).selectOption({ label: 'Java programming' });
    await page.getByLabel('Morning cohort').check();
    if (await page.getByText('Evening cohort').count()) throw Error('Incorrect batch filter');
    await page.getByLabel(/^Title/).fill('Practice');
    await page.getByLabel(/^Topic/).fill('Collections');
    await page.getByLabel(/^Skill/).selectOption('TECHNICAL');
    await page.getByLabel(/^Difficulty/).selectOption('BEGINNER');
    await page.getByLabel(/^Number/).fill('5');
    const generation = page.waitForRequest(
      (r) => r.url().endsWith('/assignments/generate-ai') && r.method() === 'POST',
    );
    await page.locator('form button.primary').click();
    const payload = (await generation).postDataJSON();
    if (payload.courseId !== 'c1' || payload.batchIds?.[0] !== 'b1')
      throw Error('Incorrect assignment IDs');
    console.log('Named courses, batch filter and assignment payload passed');
    await page.goto(url+'/trainer/work/mock-interviews')
    await page.getByRole('button',{name:'New interview',exact:true}).click()
    await page.getByRole('combobox',{name:/^Batch/}).selectOption('b1')
    await page.getByLabel(/Jay Shah/).check()
    await page.getByLabel(/Asha Patil/).check()
    if(await page.locator('.namePicker input:checked').count()!==2)throw Error('Multiple students')
    await page.getByRole('combobox',{name:/^Batch/}).selectOption('b2')
    await page.getByLabel(/Priya Kumar/).waitFor()
    if(await page.locator('.namePicker input:checked').count())throw Error('Multi-selection survived batch change')
    console.log('Multiple students and reset passed')
    await page.goto(url + '/trainer/work/resumes');
    await page.locator('.actionBar').getByText('Analyze with AI').click();
    await page.getByRole('combobox',{name:/^Batch/}).selectOption('b1');
    await page.getByPlaceholder('Search student\u2026').fill('asha');
    if (await page.getByText(/Jay Shah/).count()) throw Error('Student search failed');
    await page.getByLabel(/Asha Patil/).check();
    await page.getByRole('combobox',{name:/^Batch/}).selectOption('b2');
    await page.getByLabel(/Priya Kumar/).waitFor();
    if (await page.locator('.namePicker input:checked').count()) throw Error('Stale selection');
    await page.getByLabel(/Priya Kumar/).check();
    const analyze = page.waitForRequest(
      (r) => r.url().includes('/students/s3/resume/analyze') && r.method() === 'GET',
    );
    await page.locator('form button.primary').click();
    await analyze;
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    await page.goto(url + '/trainer/settings');
    await page.getByLabel('Dark', { exact: true }).check();
    await page.getByLabel('Font family').selectOption('serif');
    await page.getByLabel('Text size').selectOption('larger');
    await page.goto(url + '/trainer/profile');
    await page.getByRole('heading', { name: 'My workspace' }).waitFor();
    if (
      !(await page.evaluate(
        () =>
          document.documentElement.dataset.theme === 'dark' &&
          getComputedStyle(document.body).fontFamily.includes('Georgia'),
      ))
    )
      throw Error('Appearance persistence');
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await page.waitForTimeout(320);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        throw Error('Profile overflow ' + width);
    }
    await page.getByRole('button', { name: 'Toggle dark mode' }).click();
    await page.goto(url + '/trainer/settings');
    await page.getByText('Restore defaults').click();
    console.log('Student search, batch switching, sidebar, dark mode and profile passed');
    await page.goto(url + '/student/work/quizzes');
    await page.getByText('Start quiz').click();
    await page.getByText('Three', { exact: true }).click();
    const [violation] = await Promise.all([
      page.waitForRequest(r => r.method() === 'POST' && r.url().endsWith('/student/quizzes/test/violation'), { timeout: 15000 }),
      page.evaluate(() => document.dispatchEvent(new Event('paste', { cancelable: true }))),
    ]);
    if (violation.postDataJSON().type !== 'PASTE_ATTEMPT') throw Error('Quiz event missing');
    await page.getByText('Four', { exact: true }).click();
    await page.getByText('Five', { exact: true }).click();
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished),
        );
      });
      if (
        !(await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('.quizQuestion .option')].every((el) => {
              const a = el.querySelector('input').getBoundingClientRect(),
                b = el.querySelector('span').getBoundingClientRect();
              return (
                a.width < 23 &&
                b.left - a.right < 16 &&
                b.left >= a.right &&
                Math.abs((a.top + a.bottom - b.top - b.bottom) / 2) < 2
              );
            }),
        ))
      )
        throw Error('Quiz control alignment ' + width);
    }
    page.once('dialog', (dialog) => dialog.accept());
    const submit = page.waitForRequest(
      (r) => r.url().endsWith('/student/quizzes/test/submit') && r.method() === 'POST',
    );
    await page.getByText('Submit quiz').click();
    const answers = (await submit).postDataJSON().answers;
    if (answers.a[0] !== 'Three' || answers.b.length !== 2) throw Error('Wrong quiz answers');
    console.log('Quiz alignment, selection and submission passed');
    await page.goto(url + '/login');
    await page.locator('#email').fill('test@example.test');
    await page.locator('#password').fill('local-test');
    await page.locator('button[type=submit]').click();
    await page.getByPlaceholder('Enter OTP').fill('123456');
    await page.locator('button[type=submit]').click();
    await page.waitForURL('**/student/dashboard');
    await page.getByRole('heading', { name: 'Quick actions' }).waitFor();
    await page.setViewportSize({ width: 375, height: 850 });
    await page.getByLabel('Toggle navigation').click();
    await page.getByRole('link', { name: 'Resume', exact: true }).first().click();
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'test.pdf', mimeType: 'application/pdf', buffer: Buffer.from('fixture') });
    const request = page.waitForRequest(
      (r) => r.url().endsWith('/student/resume') && r.method() === 'POST',
    );
    await page.getByText('Upload PDF', { exact: true }).click();
    const req = await request;
    if (
      req.headers().authorization !== 'Bearer test-only' ||
      !req.headers()['content-type'].includes('multipart/form-data; boundary=')
    )
      throw Error('Upload contract failed');
    console.log('Sign-in, OTP, dashboard, drawer, multipart and bearer checks passed');
  } finally {
    await browser.close();
    server.close();
  }
});
