'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.E2E_SHOTS_DIR || path.join(require('node:os').tmpdir(), 'senfluve-e2e-shots');
fs.mkdirSync(OUT, { recursive: true });
let pass = 0;
const fails = [];
function check(name, cond, detail = '') {
  if (cond) { pass += 1; console.log('PASS  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 110) : '')); }
  else { fails.push(name); console.log('FAIL  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 200) : '')); }
}
async function noOverflow(page, label, expected = 390) {
  const info = await page.evaluate(() => ({ vw: window.innerWidth, sw: document.documentElement.scrollWidth }));
  check('no overflow ' + label, info.sw <= expected + 1 && info.vw <= expected + 1, `${info.sw} vs ${expected} (layout vw ${info.vw})`);
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 401/.test(m.text())) errs.push(m.text()); });
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await page.locator('input[name="email"]').waitFor();
  await noOverflow(page, '390 admin login');
  await page.screenshot({ path: OUT + '/mobile-admin-login.png' });
  check('login brand visible on mobile', await page.locator('.login-brand-copy h1').isVisible());
  const fill = page.locator('#fill-demo');
  if (await fill.count()) await fill.first().tap();
  else {
    await page.locator('input[name="email"]').fill('admin@senfluve.com');
    await page.locator('input[name="password"]').fill('admin1234');
  }
  await Promise.all([page.waitForSelector('.admin-shell', { timeout: 8000 }), page.locator('form button[type="submit"]').first().tap()]);
  await page.waitForTimeout(600);
  check('mobile admin: lands on dashboard', page.url().includes('#/dashboard'), page.url());
  await noOverflow(page, '390 admin dashboard');
  await page.screenshot({ path: OUT + '/mobile-admin-dashboard.png' });

  const ham = page.locator('[data-sidebar-toggle]');
  check('mobile admin: hamburger visible', await ham.isVisible());
  const hamBox = await ham.boundingBox();
  check('mobile admin: hamburger >= 40px tap target', hamBox && hamBox.width >= 40 && hamBox.height >= 40, JSON.stringify(hamBox));
  check('mobile admin: sidebar starts off-canvas', !(await page.locator('#admin-sidebar').evaluate((el) => { const r = el.getBoundingClientRect(); return r.right > 10; })));
  await ham.tap();
  await page.waitForTimeout(350);
  check('mobile admin: sidebar opens', await page.evaluate(() => document.body.classList.contains('sidebar-open')) && (await ham.getAttribute('aria-expanded')) === 'true');
  const sb = await page.locator('#admin-sidebar').boundingBox();
  check('mobile admin: sidebar inside viewport', sb && sb.x >= -1 && sb.x + sb.width <= 391, JSON.stringify(sb));
  check('mobile admin: backdrop visible', await page.locator('.sidebar-backdrop').isVisible());
  await page.screenshot({ path: OUT + '/mobile-admin-sidebar.png' });
  // focus inside sidebar after open
  const focusInSidebar = await page.evaluate(() => document.getElementById('admin-sidebar').contains(document.activeElement));
  check('mobile admin: focus moves into sidebar', focusInSidebar, await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 30)));
  // escape closes
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check('mobile admin: Escape closes sidebar', !(await page.evaluate(() => document.body.classList.contains('sidebar-open'))));
  check('mobile admin: focus returns to hamburger', await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-sidebar-toggle')));
  // open again + navigate via sidebar link
  await ham.tap();
  await page.waitForTimeout(350);
  await Promise.all([page.waitForFunction(() => location.hash.startsWith('#/orders')), page.locator('#admin-sidebar a[href="#/orders"]').tap()]);
  await page.waitForTimeout(500);
  check('mobile admin: sidebar link navigates + closes', page.url().includes('#/orders') && !(await page.evaluate(() => document.body.classList.contains('sidebar-open'))), page.url());
  await noOverflow(page, '390 admin orders');
  await page.screenshot({ path: OUT + '/mobile-admin-orders.png' });
  // backdrop closes
  await ham.tap();
  await page.waitForTimeout(300);
  await page.locator('.sidebar-backdrop').tap({ position: { x: 370, y: 400 } });
  await page.waitForTimeout(300);
  check('mobile admin: backdrop tap closes sidebar', !(await page.evaluate(() => document.body.classList.contains('sidebar-open'))));

  // order detail mobile
  await page.waitForTimeout(300);
  const row = page.locator('.data-table tbody tr').first();
  if (await row.count()) {
    await row.tap();
    await page.waitForTimeout(700);
    check('mobile admin: order row opens detail', page.url().includes('#/orders/'), page.url());
    await noOverflow(page, '390 admin order detail');
    await page.screenshot({ path: OUT + '/mobile-admin-order.png' });
    const hasScrollableTable = await page.evaluate(() => Array.from(document.querySelectorAll('.table-wrap, .table-scroll')).some((el) => el.scrollWidth > el.clientWidth + 1));
    console.log('INFO  order detail has inner-scroll table:', hasScrollableTable);
  }
  // all admin routes at 390
  for (const [name, hash] of [['products', '#/products'], ['customers', '#/customers'], ['reviews', '#/reviews'], ['messages', '#/messages'], ['subscribers', '#/subscribers'], ['settings', '#/settings'], ['search', '#/search?q=demo']]) {
    await page.goto(BASE + '/admin' + hash, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    await noOverflow(page, '390 admin ' + name);
    await page.screenshot({ path: OUT + '/mobile-admin-' + name + '.png' });
  }
  // product modal mobile
  await page.goto(BASE + '/admin#/products', { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  const addBtn = page.locator('.page-actions .btn-primary, [data-action="new-product"]').first();
  if (await addBtn.count()) {
    await addBtn.tap();
    await page.waitForTimeout(500);
    const modal = page.locator('.modal');
    check('mobile admin: product modal opens', await modal.first().isVisible());
    const mb = await modal.first().boundingBox();
    check('mobile admin: modal fits viewport', mb && mb.x >= -1 && mb.x + mb.width <= 391, JSON.stringify(mb));
    await page.screenshot({ path: OUT + '/mobile-admin-product-modal.png' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
  }
  // settings save bar no overflow
  await page.goto(BASE + '/admin#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  const input = page.locator('input[name="announcement_text"], [data-settings-form] input[type="text"]').first();
  if (await input.count()) {
    await input.fill((await input.inputValue()) + ' ');
    await page.waitForTimeout(250);
    const bar = page.locator('.settings-save-bar');
    if (await bar.count() && await bar.isVisible()) {
      const bb = await bar.boundingBox();
      check('mobile admin: settings save bar fits', bb && bb.x >= -1 && bb.x + bb.width <= 391, JSON.stringify(bb));
    }
  }
  check('admin mobile: no console/page errors', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // tablet 768 + desktop 1440 quick overflow
  for (const width of [768, 1024, 1440]) {
    const c = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await c.newPage();
    await p.goto(BASE + '/admin', { waitUntil: 'networkidle' });
    await p.locator('input[name="email"]').waitFor();
    const f = p.locator('#fill-demo');
    if (await f.count()) await f.first().click();
    await Promise.all([p.waitForSelector('.admin-shell', { timeout: 8000 }), p.locator('form button[type="submit"]').first().click()]);
    await p.waitForTimeout(500);
    const sideDocked = await p.locator('#admin-sidebar').evaluate((el) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.width > 100; });
    check(`width ${width}: admin sidebar ${width >= 1024 ? 'docked' : 'off-canvas'}`, width >= 1024 ? sideDocked : !sideDocked);
    const hamVis = await p.locator('[data-sidebar-toggle]').isVisible();
    check(`width ${width}: hamburger ${width >= 1024 ? 'hidden' : 'shown'}`, width >= 1024 ? !hamVis : hamVis, String(hamVis));
    for (const hash of ['#/dashboard', '#/orders', '#/products', '#/settings']) {
      await p.goto(BASE + '/admin' + hash, { waitUntil: 'networkidle' });
      await p.waitForTimeout(450);
      const info = await p.evaluate(() => ({ vw: window.innerWidth, sw: document.documentElement.scrollWidth }));
      if (info.sw > info.vw + 1) check(`width ${width} admin ${hash} overflow`, false, `${info.sw} > ${info.vw}`);
    }
    await c.close();
  }
  console.log(`\n${pass}/${pass + fails.length} passed`);
  if (fails.length) console.log('FAILED:\n - ' + fails.join('\n - '));
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})().catch((err) => { console.error('SCRIPT ERROR', err); process.exit(2); });
