'use strict';

/*
 * Senfluve end-to-end tests.
 *
 * Each suite runs against its own freshly seeded temporary database and a
 * throwaway server on a free local port, so the tests never touch `data/senfluve.db`
 * and can run while your dev server is up.
 *
 * Requirements:
 *   - Node.js >= 22.5
 *   - `npm install` (installs playwright-core)
 *   - A Chrome / Chromium binary. By default the Windows Chrome path is used;
 *     set CHROME_PATH to override (e.g. on macOS/Linux or a non-standard install).
 *
 * Usage:
 *   npm run test:e2e
 *   npm run test:e2e -- --suite storefront        (substring filter)
 *   set E2E_SHOTS_DIR=C:\some\folder              (export screenshots there)
 */

const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SUITES = [
  { name: 'storefront desktop', file: 'suites/store-desktop.js' },
  { name: 'storefront mobile, reduced motion & no-JS', file: 'suites/store-mobile.js' },
  { name: 'admin desktop', file: 'suites/admin-desktop.js' },
  { name: 'admin mobile & responsive', file: 'suites/admin-mobile.js' },
];

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  process.platform === 'win32' && 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  process.platform === 'win32' && 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.platform === 'win32' && path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
  process.platform === 'darwin' && '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  process.platform === 'linux' && '/usr/bin/google-chrome',
  process.platform === 'linux' && '/usr/bin/chromium',
  process.platform === 'linux' && '/usr/bin/chromium-browser',
].filter(Boolean);

function findChrome() {
  return CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate)) || '';
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function seedDatabase(dbPath) {
  const result = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/seed.js', '--reset'], {
    cwd: ROOT,
    env: { ...process.env, SENFLUVE_DB: dbPath },
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`Could not seed the test database.\n${result.stderr || result.stdout}`);
  }
}

function startServer(dbPath, port, logDir) {
  const out = fs.openSync(path.join(logDir, 'server-out.log'), 'w');
  const err = fs.openSync(path.join(logDir, 'server-err.log'), 'w');
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], {
    cwd: ROOT,
    env: { ...process.env, SENFLUVE_DB: dbPath, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', out, err],
  });
  child.__logDir = logDir;
  return child;
}

async function waitForServer(base, child, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`Test server exited early with code ${child.exitCode}.`);
    try {
      const res = await fetch(`${base}/robots.txt`);
      if (res.status < 500) return;
    } catch {
      /* not listening yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('Timed out waiting for the test server to start.');
}

function stopServer(child) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    child.once('exit', finish);
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
    setTimeout(() => {
      if (!settled) {
        try {
          child.kill('SIGKILL');
        } catch {
          /* already gone */
        }
        finish();
      }
    }, 5000).unref();
  });
}

function serverErrors(logDir) {
  try {
    return fs.readFileSync(path.join(logDir, 'server-err.log'), 'utf8').trim().split(/\r?\n/).slice(-12).join('\n');
  } catch {
    return '';
  }
}

function runSuite(file, env, timeoutMs = 8 * 60 * 1000) {
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const done = (code) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(code);
    };
    const child = spawn(process.execPath, [path.join(__dirname, file)], { cwd: ROOT, env, stdio: 'inherit' });
    timer = setTimeout(() => {
      console.error(`\n[e2e] ${file} exceeded ${Math.round(timeoutMs / 60000)} minutes — stopping it.`);
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      else child.kill('SIGKILL');
      done(1);
    }, timeoutMs);
    child.on('exit', (code, signal) => done(code === null ? (signal ? 1 : 0) : code));
    child.on('error', () => done(1));
  });
}

function removeDir(dir) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch {
      /* WAL files can stay locked for a moment on Windows */
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  let filter = '';
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--suite' && args[i + 1]) filter = args[++i];
    else if (args[i].startsWith('--suite=')) filter = args[i].slice('--suite='.length);
  }

  let chromium;
  try {
    ({ chromium } = require('playwright-core'));
  } catch {
    console.error('playwright-core is not installed. Run `npm install` (or `npm.cmd install` in PowerShell) first.');
    process.exit(1);
  }
  void chromium;

  const chrome = findChrome();
  if (!chrome) {
    console.error('No Chrome / Chromium binary found. Set CHROME_PATH to your browser executable and run again.');
    console.error('Looked in:\n  ' + CHROME_CANDIDATES.join('\n  '));
    process.exit(1);
  }

  const selected = SUITES.filter((suite) => !filter || suite.name.includes(filter) || suite.file.includes(filter));
  if (!selected.length) {
    console.error(`No suite matches "${filter}". Available suites:\n  ` + SUITES.map((s) => s.name).join('\n  '));
    process.exit(1);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'senfluve-e2e-'));
  const dbPath = path.join(tmpDir, 'senfluve-test.db');
  const shotsDir = process.env.E2E_SHOTS_DIR || path.join(tmpDir, 'shots');
  fs.mkdirSync(shotsDir, { recursive: true });

  console.log('Senfluve e2e');
  console.log(`  browser: ${chrome}`);
  console.log(`  temp db: ${dbPath}${process.env.E2E_SHOTS_DIR ? `\n  screenshots: ${shotsDir}` : ''}\n`);

  const results = [];
  try {
    for (const suite of selected) {
      seedDatabase(dbPath);
      const port = await freePort();
      const base = `http://127.0.0.1:${port}`;
      const server = startServer(dbPath, port, tmpDir);
      const started = Date.now();
      try {
        await waitForServer(base, server);
      } catch (error) {
        await stopServer(server);
        console.error(`\n[e2e] ${suite.name}: could not start the test server — ${error.message}`);
        const err = serverErrors(tmpDir);
        if (err) console.error(err);
        results.push({ name: suite.name, ok: false, seconds: 0 });
        continue;
      }

      console.log(`\n${'─'.repeat(72)}\n▶ ${suite.name}  (${base})\n${'─'.repeat(72)}`);
      const code = await runSuite(suite.file, {
        ...process.env,
        BASE_URL: base,
        CHROME_PATH: chrome,
        E2E_SHOTS_DIR: shotsDir,
        SENFLUVE_DB: dbPath,
      });
      await stopServer(server);
      const seconds = Math.round((Date.now() - started) / 1000);
      const ok = code === 0;
      console.log(`\n${ok ? '✔' : '✘'} ${suite.name}: ${ok ? 'passed' : 'FAILED'} in ${seconds}s`);
      if (!ok) {
        const err = serverErrors(tmpDir);
        if (err) console.log('  Server stderr (tail):\n  ' + err.split('\n').join('\n  '));
      }
      results.push({ name: suite.name, ok, seconds });
    }
  } finally {
    if (!process.env.E2E_KEEP_TMP) removeDir(tmpDir);
  }

  console.log(`\n${'═'.repeat(72)}\nE2E summary`);
  for (const result of results) {
    console.log(`  ${result.ok ? '✔' : '✘'} ${result.name} (${result.seconds}s)`);
  }
  const failed = results.filter((result) => !result.ok);
  console.log(`${results.length - failed.length}/${results.length} suites passed${process.env.E2E_KEEP_TMP ? `\nArtifacts kept in ${tmpDir}` : ''}`);
  if (process.env.E2E_SHOTS_DIR) console.log(`Screenshots: ${shotsDir}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((error) => {
  console.error('[e2e] fatal', error);
  process.exit(1);
});
