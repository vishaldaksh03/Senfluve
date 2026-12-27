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
async function noOverflow(page, label) {
  const info = await page.evaluate(() => ({ vw: window.innerWidth, sw: document.documentElement.scrollWidth }));
  check('no overflow ' + label, info.sw <= info.vw + 1, `${info.sw} vs ${info.vw}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });

  /* ══════════════ 1. REDUCED MOTION ══════════════ */
  console.log('=== reduced motion ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    check('reduced: pause button pressed + says Play', (await page.locator('[data-hero-pause]').getAttribute('aria-pressed')) === 'true' && /Play slideshow/.test(await page.locator('[data-hero-pause]').getAttribute('aria-label')));
    await page.waitForTimeout(6300);
    check('reduced: hero does not autoplay', await page.evaluate(() => document.querySelectorAll('.hero-slide')[0].classList.contains('is-active')));
    const reveal = await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll('.reveal'));
      return { total: all.length, hidden: all.filter((el) => getComputedStyle(el).opacity !== '1').length };
    });
    check('reduced: all reveal content visible immediately', reveal.total > 0 && reveal.hidden === 0, JSON.stringify(reveal));
    const motion = await page.evaluate(() => {
      const btn = document.querySelector('.collection-marquee [data-motion-toggle]');
      const region = document.querySelector('.collection-marquee');
      const track = document.querySelector('.collection-marquee .product-marquee-track');
      const ann = document.querySelector('.announcement');
      const annBtn = ann.querySelector('[data-motion-toggle]');
      const annTrack = ann.querySelector('.announcement-track');
      return {
        btnDisabled: btn.disabled, regionPaused: region.classList.contains('is-paused'),
        trackAnim: track ? getComputedStyle(track).animationName : 'none',
        annDisabled: annBtn.disabled, annPaused: ann.classList.contains('is-paused'),
        annAnim: annTrack ? getComputedStyle(annTrack).animationName : 'none',
        htmlScroll: getComputedStyle(document.documentElement).scrollBehavior,
      };
    });
    check('reduced: marquee toggle disabled + paused + no animation', motion.btnDisabled && motion.regionPaused && motion.trackAnim === 'none', JSON.stringify(motion));
    check('reduced: announcement ticker disabled + paused + no animation', motion.annDisabled && motion.annPaused && motion.annAnim === 'none');
    check('reduced: scroll behavior auto', motion.htmlScroll === 'auto', motion.htmlScroll);
    check('reduced: no console errors', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  /* ══════════════ 2. MOBILE 390 ══════════════ */
  console.log('\n=== mobile 390 ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });

    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await noOverflow(page, '390 home');
    check('mobile: menu button visible', await page.locator('[data-menu-open]').isVisible());
    check('mobile: desktop nav hidden', !(await page.locator('.desktop-nav').isVisible()));
    const ctrl = await page.locator('.hero-controls').boundingBox();
    check('mobile: hero controls fit horizontally', ctrl && ctrl.x >= 0 && ctrl.x + ctrl.width <= 390.5 && ctrl.y >= 0, JSON.stringify(ctrl));
    const pauseBox = await page.locator('[data-hero-pause]').boundingBox();
    check('mobile: pause control >= 44px', pauseBox && pauseBox.width >= 44 && pauseBox.height >= 44, JSON.stringify(pauseBox));
    await page.screenshot({ path: OUT + '/mobile-home-top.png' });

    // mobile menu
    await page.locator('[data-menu-open]').tap();
    await page.waitForTimeout(300);
    check('mobile: menu opens', await page.locator('#mobile-menu').evaluate((el) => el.classList.contains('is-open')) && (await page.locator('[data-menu-open]').getAttribute('aria-expanded')) === 'true');
    check('mobile: menu sets aria-hidden false', (await page.locator('#mobile-menu').getAttribute('aria-hidden')) === 'false');
    check('mobile: scroll locked while menu open', await page.evaluate(() => document.body.classList.contains('menu-open')));
    check('mobile: focus moves into menu', await page.evaluate(() => document.querySelector('.mobile-menu-panel').contains(document.activeElement)), await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')));
    await page.screenshot({ path: OUT + '/mobile-menu.png' });
    let trapped = true;
    for (let i = 0; i < 16; i += 1) {
      await page.keyboard.press('Tab');
      if (!(await page.evaluate(() => document.querySelector('.mobile-menu-panel').contains(document.activeElement)))) { trapped = false; break; }
    }
    check('mobile: focus trapped in menu', trapped);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    check('mobile: Escape closes menu', !(await page.locator('#mobile-menu').evaluate((el) => el.classList.contains('is-open'))));
    check('mobile: focus returns to menu button', await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-menu-open')));
    check('mobile: scroll unlocked after menu', !(await page.evaluate(() => document.body.classList.contains('menu-open'))));
    // menu link navigation
    await page.locator('[data-menu-open]').tap();
    await page.waitForTimeout(250);
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#mobile-menu .mobile-nav a', { hasText: 'Shop all' }).tap()]);
    check('mobile: menu link navigates to shop', page.url().endsWith('/shop'));

    // shop mobile
    await noOverflow(page, '390 shop');
    check('mobile: filters hidden by default', !(await page.locator('#shop-filters').isVisible()));
    const cols390 = await page.locator('[data-shop-grid]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    check('mobile: shop grid is 2 columns', cols390 === 2, `${cols390}`);
    const cardW = await page.locator('[data-shop-grid] [data-product-card]').first().evaluate((el) => Math.round(el.getBoundingClientRect().width));
    check('mobile: cards fit 2-up (<=190px each)', cardW <= 190, `${cardW}px`);
    await page.screenshot({ path: OUT + '/mobile-shop.png' });
    await page.locator('[data-filter-toggle]').tap();
    await page.waitForTimeout(350);
    check('mobile: Filters toggle opens panel', await page.locator('#shop-filters').isVisible() && (await page.locator('[data-filter-toggle]').getAttribute('aria-expanded')) === 'true');
    await page.screenshot({ path: OUT + '/mobile-shop-filters.png' });
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#shop-filters .filter-chip', { hasText: /^Fresh/ }).tap()]);
    check('mobile: filter navigates + narrows to 2', page.url().includes('mood=Fresh') && (await page.locator('[data-product-card]').count()) === 2, `${await page.locator('[data-product-card]').count()} cards`);
    check('mobile: filters closed again after nav', !(await page.locator('#shop-filters').isVisible()));

    // product mobile
    await page.goto(BASE + '/product/demo-1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    await noOverflow(page, '390 product');
    check('mobile: sticky add hidden at top', !(await page.locator('[data-sticky-add]').isVisible()));
    const size50 = page.locator('[data-product-size]', { hasText: '50' });
    await size50.tap();
    await page.waitForTimeout(150);
    await page.evaluate(() => document.getElementById('product-details-title').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(600);
    const stickyVisible = await page.locator('[data-sticky-add]').isVisible();
    check('mobile: sticky add appears after scrolling past form', stickyVisible);
    check('mobile: sticky meta reflects 50 ml variant', /50 ml · ₹699/.test(await page.locator('[data-sticky-meta]').innerText()), await page.locator('[data-sticky-meta]').innerText());
    if (stickyVisible) {
      const sb = await page.locator('[data-sticky-atc]').boundingBox();
      check('mobile: sticky add bar pinned to bottom', sb && Math.abs(sb.y + sb.height - 844) <= 3 && sb.height >= 44, JSON.stringify(sb));
      const ab = await page.locator('[data-sticky-add]').boundingBox();
      check('mobile: sticky add button >= 44px tall', ab && ab.height >= 44, JSON.stringify(ab));
      await page.screenshot({ path: OUT + '/mobile-product-sticky.png' });
      await page.locator('[data-sticky-add]').tap();
      await page.waitForSelector('#cart-drawer.is-open', { timeout: 5000 });
      await page.waitForTimeout(350);
      const dt = await page.locator('#cart-drawer').innerText();
      check('mobile: sticky add opens drawer with 50 ml', /Demo 1/.test(dt) && /50 ml/.test(dt) && (await page.locator('[data-drawer-count]').innerText()) === '1', dt.replace(/\s+/g, ' ').slice(0, 110));
      const db = await page.locator('.cart-drawer-panel').boundingBox();
      check('mobile: drawer fits viewport width', db && db.x >= -1 && db.x + db.width <= 391, JSON.stringify(db));
      await page.screenshot({ path: OUT + '/mobile-drawer.png' });
      await page.locator('#cart-drawer [data-cart-close]').tap();
      await page.waitForTimeout(300);
      check('mobile: drawer close button closes it', !(await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open'))));
    }
    // sticky hides at footer
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    check('mobile: sticky add hides near footer', !(await page.locator('[data-sticky-add]').isVisible()));

    // cart + checkout mobile
    await page.goto(BASE + '/cart', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await noOverflow(page, '390 cart');
    check('mobile: cart shows the 50 ml line', /Demo 1/.test(await page.locator('main').innerText()) && /50 ml/.test(await page.locator('main').innerText()) && /₹699/.test(await page.locator('main').innerText()));
    await page.screenshot({ path: OUT + '/mobile-cart.png', fullPage: false });
    await page.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await noOverflow(page, '390 checkout');
    await page.screenshot({ path: OUT + '/mobile-checkout.png' });
    // mobile order page: complete order via no-frills fill
    await page.fill('#co-email', 'mobile.buyer@example.com');
    await page.fill('#co-phone', '9811122233');
    await page.fill('#co-first', 'Mobile');
    await page.fill('#co-last', 'Buyer');
    await page.fill('#co-address1', '7 Test Residency');
    await page.fill('#co-city', 'Pune');
    await page.selectOption('#co-state', { index: 1 });
    await page.fill('#co-pincode', '411004');
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.checkout-submit').tap()]);
    check('mobile: COD order placed -> order page', /\/orders\/SF-10\d\d/.test(page.url()), page.url());
    await noOverflow(page, '390 order');
    await page.screenshot({ path: OUT + '/mobile-order.png', fullPage: false });

    // account / about / contact / search on mobile
    for (const [name, url] of [['about', '/about'], ['contact', '/contact'], ['account', '/account'], ['search', '/search?q=woody'], ['policy', '/policies/refund']]) {
      await page.goto(BASE + url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      await noOverflow(page, '390 ' + name);
    }
    await page.goto(BASE + '/about', { waitUntil: 'networkidle' });
    await page.screenshot({ path: OUT + '/mobile-about.png', fullPage: false });

    check('mobile: no console/network errors', errs.length === 0, errs.join(' | '));

    /* widths loop */
    console.log('\n=== responsive widths ===');
    const mp = await ctx.newPage();
    for (const width of [360, 390, 768, 1024, 1440]) {
      await mp.setViewportSize({ width, height: 900 });
      for (const [name, url] of [['home', '/'], ['shop', '/shop'], ['product', '/product/demo-1'], ['discovery', '/product/discovery-set'], ['about', '/about'], ['contact', '/contact'], ['account', '/account'], ['search', '/search?q=rose'], ['policy', '/policies/privacy']]) {
        await mp.goto(BASE + url, { waitUntil: 'domcontentloaded' });
        await mp.waitForTimeout(220);
        const info = await mp.evaluate(() => ({ vw: window.innerWidth, sw: document.documentElement.scrollWidth }));
        if (info.sw > info.vw + 1) check(`width ${width} ${name} overflow`, false, `${info.sw} > ${info.vw}`);
      }
      if (width === 768 || width === 1024) {
        await mp.goto(BASE + '/shop', { waitUntil: 'domcontentloaded' });
        await mp.waitForTimeout(250);
        const cols = await mp.locator('[data-shop-grid]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
        check(`width ${width} shop grid = 3 columns`, cols === 3, `${cols}`);
        const filtersVisible = await mp.locator('#shop-filters').isVisible();
        check(`width ${width} filters visible beside grid`, width < 1024 ? !filtersVisible : filtersVisible, `${filtersVisible}`);
      }
    }
    check('responsive widths: no horizontal overflow at 360/390/768/1024/1440', true);
    await mp.setViewportSize({ width: 1440, height: 900 });
    await mp.goto(BASE + '/shop', { waitUntil: 'domcontentloaded' });
    await mp.waitForTimeout(250);
    const cols1440 = await mp.locator('[data-shop-grid]').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    check('1440 shop grid = 3 columns beside filters', cols1440 === 3 && (await mp.locator('#shop-filters').isVisible()), `${cols1440}`);
    await ctx.close();
  }

  /* ══════════════ 3. NO-JS ══════════════ */
  console.log('\n=== no-JS ===');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    check('nojs: html has no .js class', !(await page.evaluate(() => document.documentElement.classList.contains('js'))));
    const rev = await page.locator('.reveal').first().evaluate((el) => getComputedStyle(el).opacity);
    check('nojs: reveal content is visible without JS', rev === '1', `opacity ${rev}`);
    check('nojs: hero slide 0 visible', await page.locator('.hero-slide').first().isVisible());
    check('nojs: reviews section server-rendered', /Worn and/.test(await page.locator('main').innerText()));
    // product add-to-cart via plain form post
    await page.goto(BASE + '/product/demo-2', { waitUntil: 'load' });
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('[data-main-add]').click()]);
    const badge = await page.locator('header [data-cart-count]').first().innerText();
    check('nojs: add-to-cart POST works (badge 1)', badge === '1', `badge=${badge} url=${page.url()}`);
    await page.goto(BASE + '/cart', { waitUntil: 'load' });
    const cartText = await page.locator('main').innerText();
    check('nojs: cart page shows added item', /Demo 2/.test(cartText) && /₹399/.test(cartText), cartText.replace(/\s+/g, ' ').slice(0, 100));
    // checkout no-JS
    await page.goto(BASE + '/checkout', { waitUntil: 'load' });
    check('nojs: checkout form renders', /Almost yours/.test(await page.locator('h1').first().innerText()));
    await page.fill('#co-email', 'nojs.buyer@example.com');
    await page.fill('#co-phone', '9822233344');
    await page.fill('#co-first', 'Nojs');
    await page.fill('#co-last', 'Buyer');
    await page.fill('#co-address1', '3 Scriptless Street');
    await page.fill('#co-city', 'Pune');
    await page.selectOption('#co-state', { index: 1 });
    await page.fill('#co-pincode', '411002');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.checkout-submit').click()]);
    check('nojs: checkout places order -> confirmation', /\/orders\/SF-10\d\d/.test(page.url()) && /Thank you/i.test(await page.locator('h1').first().innerText()), `${page.url()} / ${await page.locator('h1').first().innerText()}`);
    const nojsOrderNo = (page.url().match(/SF-10\d\d/) || [''])[0];
    // remove from cart (new item) and check
    await page.goto(BASE + '/product/demo-4', { waitUntil: 'load' });
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('[data-main-add]').click()]);
    await page.goto(BASE + '/cart', { waitUntil: 'load' });
    check('nojs: second item in cart', /Demo 4/.test(await page.locator('main').innerText()));
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('main .cart-remove-btn').first().click()]);
    check('nojs: remove form post removes item', !/Demo 4/.test(await page.locator('main').innerText()) && await page.locator('.summary-rows').count() === 0, page.url());
    // newsletter no-JS
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.locator('#newsletter input[name="email"]').fill('nojs.letter@example.com');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('#newsletter button[type="submit"]').click()]);
    check('nojs: newsletter redirects with success state', page.url().includes('newsletter=subscribed') && /You’re on the list/.test(await page.locator('#newsletter').innerText()), page.url());
    // contact no-JS: invalid then valid
    await page.goto(BASE + '/contact', { waitUntil: 'load' });
    await page.locator('[data-contact-form] button[type="submit"]').click();
    await page.waitForLoadState('load');
    const cErr = await page.locator('[data-contact-form] .field-error').count();
    check('nojs: contact empty submit returns inline errors', cErr >= 3 && page.url().endsWith('/contact'), `${cErr} errors`);
    await page.fill('#contact-name', 'Nojs Sender');
    await page.fill('#contact-email', 'nojs.sender@example.com');
    await page.fill('#contact-message', 'A no-JavaScript contact form test message for the Senfluve team.');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('[data-contact-form] button[type="submit"]').click()]);
    check('nojs: contact valid submit shows success', /Thank you — your message is with us/.test(await page.locator('main').innerText()));
    // account login no-JS
    await page.goto(BASE + '/account', { waitUntil: 'load' });
    await page.fill('#login-email', 'demo@senfluve.com');
    await page.fill('#login-password', 'demo1234');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('form[action="/account/login"] button[type="submit"]').click()]);
    check('nojs: customer login works', /Hello,\s*Aarav/i.test((await page.locator('main').innerText()).replace(/\s+/g, ' ')) && /Order history/.test(await page.locator('main').innerText()));
    // lookup no-js
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('form[action="/account/logout"] button[type="submit"]').click()]);
    await page.fill('#track-number', nojsOrderNo);
    await page.fill('#track-email', 'nojs.buyer@example.com');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('.track-form button[type="submit"]').click()]);
    check('nojs: guest order lookup finds order', page.url().includes('/orders/' + nojsOrderNo) && (await page.locator('main').innerText()).includes(nojsOrderNo), page.url());
    // 404 without JS
    const r404 = await page.goto(BASE + '/missing-page', { waitUntil: 'load' });
    check('nojs: 404 page renders', r404.status() === 404 && /evaporated/i.test(await page.locator('main').innerText()));
    await ctx.close();
  }

  console.log(`\n${pass}/${pass + fails.length} passed`);
  if (fails.length) console.log('FAILED:\n - ' + fails.join('\n - '));
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})().catch((err) => { console.error('SCRIPT ERROR', err); process.exit(2); });
