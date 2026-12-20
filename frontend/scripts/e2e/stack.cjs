// All app traffic, mail and database writes stay on loopback. No developer .env files.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

const inbox = require('./mail.cjs');

const root = path.resolve(__dirname, '../..');
const target = path.resolve(root, '../backend/target', process.env.E2E_BUILD_DIR || '.');
const host = '127.0.0.1';
const origin = 'http://' + host + ':14178';
const api = 'http://' + host + ':18743';
const admin = 'administrator@example.test';
const secret = () => randomBytes(32).toString('hex');
const system = Object.fromEntries(
  Object.entries(process.env).filter(([name]) =>
    /^(path|java_home|systemroot|windir|temp|tmp|home|userprofile|lang|lc_all|pathext|systemdrive|localappdata|appdata)$/i.test(
      name,
    ),
  ),
);

async function until(fn, description, ms = 240000) {
  const limit = Date.now() + ms;
  do {
    if (await fn()) return;
    await delay(400);
  } while (Date.now() < limit);
  throw new Error('Timed out waiting for ' + description);
}

// Build in a separate process so the bundler releases memory before Chrome,
// MySQL and the JVM all start on the same machine.
if (require.main === module) {
  const out = process.argv[2];
  import('vite')
    .then((vite) =>
      vite.build({
        root,
        envDir: out,
        logLevel: 'error',
        define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify(api) },
        build: { outDir: path.join(out, 'dist') },
      }),
    )
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

async function withStack(test) {
  // On Windows the Oracle PATH shim can exit while its child keeps the test port open.
  const settings = require('node:child_process').spawnSync('java', ['-XshowSettings:properties', '-version'], {encoding:'utf8',windowsHide:true});
  const javaHome = settings.stderr?.match(/^\s*java\.home = (.+)$/m)?.[1]?.trim() || process.env.JAVA_HOME;
  const { chromium } = require('playwright-core');
  const jar = fs.readdirSync(target).find((f) => /^IBNextStep-.*\.jar$/.test(f));
  if (!jar) throw Error('Package the backend JAR before running the full-stack tests.');
  const out = fs.mkdtempSync(path.join(target, 'e2e-'));
  execFileSync(process.execPath, [__filename, out], {
    cwd: root,
    windowsHide: true,
    env: { ...system, RAYON_NUM_THREADS: '2' },
    stdio: 'inherit',
  });
  const pass = secret();
  const adminPassword = secret().slice(0, 18) + '!2Aa';
  console.log('Local test artifacts', path.relative(root, out));
  const docker = (args, extra = {}) =>
    execFileSync('docker', args, {
      windowsHide: true,
      timeout: 150000,
      env: { ...process.env, ...extra },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  let container,
    mail,
    server,
    browser,
    backend,
    log,
    starts = 0;
  const sql = (query) =>
    docker(
      [
        'exec',
        '-e',
        'MYSQL_PWD',
        container,
        'mysql',
        '--protocol=tcp',
        '-h127.0.0.1',
        '-uroot',
        '-N',
        'ib_test',
        '-e',
        query,
      ],
      { MYSQL_PWD: pass },
    );
  const stop = async () => {
    if (backend && backend.exitCode === null && !backend.signalCode) {
      const done = once(backend, 'exit');
      backend.kill();
      await done;
    }
  };
  const cleanup = async () => {
    await browser?.close().catch(() => {});
    await server?.close().catch(() => {});
    await stop().catch(() => {});
    mail?.close();
    if (container) {
      docker(['stop', '--time', '3', container]);
      container = undefined;
      console.log('Stopped disposable MySQL.');
    }
  };
  const interrupt = () => cleanup().finally(() => process.exit(130));
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', interrupt);
  try {
    const id = docker(
      [
        'run',
        '--rm',
        '--detach',
        '--publish',
        host + '::3306',
        '-e',
        'MYSQL_ROOT_PASSWORD',
        '-e',
        'MYSQL_DATABASE=ib_test',
        'mysql:8.4',
        '--performance-schema=OFF',
        '--innodb-buffer-pool-size=64M',
        '--max-connections=32',
      ],
      { MYSQL_ROOT_PASSWORD: pass },
    );
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Expected a fresh MySQL container ID');
    container = id;
    const port = docker(['port', container, '3306/tcp']).match(/^127\.0\.0\.1:(\d+)$/)?.[1];
    if (!port) throw Error('Missing isolated database port');
    mail = await inbox();
    const vite = await import('vite');
    const config = {
      root,
      envDir: out,
      configFile: false,
      logLevel: 'error',
      build: { outDir: path.join(out, 'dist') },
      preview: { host, port: 14178, strictPort: true },
    };
    server = await vite.preview(config);
    await until(() => {
      try {
        return sql('SELECT 1') === '1';
      } catch {
        return false;
      }
    }, 'MySQL');
    console.log('Production UI build and empty MySQL database ready');
    async function restart({ runnerOffline = false } = {}) {
      await stop();
      log = path.join(out, 'spring-' + ++starts + '.log');
      const file = fs.openSync(log, 'w');
      try {
        backend = spawn(
          javaHome ? path.join(javaHome, 'bin', 'java') : 'java',
          [
            '-Xmx320m',
            '-XX:ActiveProcessorCount=2',
            '-XX:TieredStopAtLevel=1',
            '-XX:+UseSerialGC',
            '-Duser.timezone=UTC',
            '-Dspring.mail.properties.mail.smtp.auth=false',
            '-Dspring.mail.properties.mail.smtp.starttls.enable=false',
            '-Dspring.mail.properties.mail.smtp.starttls.required=false',
            '-jar',
            path.join(target, jar),
          ],
          {
            cwd: out,
            windowsHide: true,
            stdio: ['ignore', file, file],
            env: {
              ...system,
              SERVER_ADDRESS: host,
              SERVER_PORT: '18743',
              APP_ALLOWED_ORIGINS: origin,
              MYSQL_USER: 'root',
              MYSQL_PASSWORD: pass,
              MYSQL_URL:
                'jdbc:mysql://' +
                host +
                ':' +
                port +
                '/ib_test?useSSL=false&allowPublicKeyRetrieval=true&connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true',
              APP_JWT_SECRET: secret(),
              BOOTSTRAP_ADMIN_EMAIL: admin,
              BOOTSTRAP_ADMIN_PASSWORD: adminPassword,
              APP_STORAGE_DATABASE: 'true',
              SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE: '5',
              SPRING_MAIL_HOST: host,
              SPRING_MAIL_PORT: String(mail.port),
              BREVO_SMTP_LOGIN: 'test',
              BREVO_SMTP_KEY: 'test',
              BREVO_FROM_EMAIL: 'local@example.test',
              PISTON_BASE_URL: runnerOffline
                ? 'http://127.0.0.1:1/api/v2'
                : 'http://127.0.0.1:2000/api/v2',
            },
          },
        );
      } finally {
        fs.closeSync(file);
      }
      let failed;
      backend.once('error', (e) => {
        failed = e;
      });
      await until(
        async () => {
          if (failed) throw failed;
          if (backend.exitCode !== null) throw Error('Spring Boot failed, see ' + log);
          if (!fs.readFileSync(log, 'utf8').includes('Tomcat started on port 18743')) return false;
          const result = await fetch(api + '/api/health', { signal: AbortSignal.timeout(4000) })
            .then((r) => r.json())
            .catch(() => null);
          return (
            result?.data?.app === 'UP' &&
            result.data.mysql === 'UP' &&
            +sql("select count(*) from users where role='ADMIN'") === 1
          );
        },
        'app and initial admin, see ' + log,
        240000,
      );
      console.log('Spring Boot and MySQL healthy');
    }
    await restart();
    browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true,
    });
    await test({ out, origin, api, browser, mail, admin, adminPassword, sql, restart, until });
  } finally {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', interrupt);
    await cleanup();
  }
}
module.exports = { withStack };
