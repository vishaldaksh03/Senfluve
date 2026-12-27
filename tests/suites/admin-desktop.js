'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.E2E_SHOTS_DIR || path.join(require('node:os').tmpdir(), 'senfluve-e2e-shots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('[console] ' + msg.text());
  });
  page.on('pageerror', (err) => errors.push('[pageerror] ' + err.message));

  // ---------- login ----------
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await page.locator('input[name="email"]').waitFor();
  const demoBtn = page.locator('#fill-demo');
  if (await demoBtn.count()) {
    await demoBtn.first().click();
    const ev = await page.locator('input[name="email"]').inputValue();
    check('demo fill button fills email', ev === 'admin@senfluve.com', ev);
  } else {
    console.log('INFO  no demo-fill button found');
    await page.locator('input[name="email"]').fill('admin@senfluve.com');
    await page.locator('input[name="password"]').fill('admin1234');
  }
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForSelector('.admin-shell', { timeout: 8000 });
  await page.waitForTimeout(500);
  check('login lands on dashboard', page.url().includes('#/dashboard'), page.url());

  // ---------- chart hover ----------
  const chartWrap = page.locator('[data-chart-wrap]');
  check('chart wrap present', (await chartWrap.count()) === 1);
  await chartWrap.focus();
  await page.waitForTimeout(120);
  const tipVisible = await page.locator('[data-chart-tooltip]').isVisible();
  check('chart tooltip shows on focus', tipVisible);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(80);
  const tipText = await page.locator('[data-chart-tooltip]').innerText();
  check('chart tooltip shows amount', /₹/.test(tipText), tipText.replace(/\n/g, ' / '));
  await page.locator('h1').first().click();

  // range tabs
  await page.locator('.range-tab', { hasText: '7 days' }).click();
  await page.waitForTimeout(700);
  check('range tab updates URL', page.url().includes('range=7'), page.url());
  check('range tab active', (await page.locator('.range-tab.is-active').innerText()).includes('7 days'));
  await page.locator('.range-tab', { hasText: '90 days' }).click();
  await page.waitForTimeout(700);
  check('90-day range loads', (await page.locator('.range-tab.is-active').innerText()).includes('90 days'));

  // ---------- global search ----------
  const gs = page.locator('#global-search-input');
  check('global search input exists', (await gs.count()) > 0);
  await gs.first().fill('SF-1012');
  await page.waitForTimeout(600);
  const ddVisible = await page.locator('#global-search-results').isVisible().catch(() => false);
  check('global search dropdown visible', ddVisible);
  if (ddVisible) {
    const ddText = await page.locator('#global-search-results').innerText();
    check('search dropdown lists SF-1012', ddText.includes('SF-1012'), ddText.replace(/\n/g, ' | ').slice(0, 140));
  }
  await page.screenshot({ path: OUT + '/admin-search-dropdown.png' });
  await gs.first().press('Enter');
  await page.waitForTimeout(800);
  check('global search enter goes to search page', page.url().includes('#/search?q=SF-1012'), page.url());
  check('search page shows result', (await page.locator('#admin-main').innerText()).includes('SF-1012'));

  // ---------- orders list ----------
  await page.locator('a[data-nav="orders"]').click();
  await page.waitForTimeout(700);
  check('orders list loads', page.url().endsWith('#/orders'));
  await page.locator('.filter-tab', { hasText: 'Unfulfilled' }).click();
  await page.waitForTimeout(700);
  const rowCount = await page.locator('[data-order-row]').count();
  check('unfulfilled tab filters rows', rowCount > 0 && rowCount < 12, `${rowCount} rows`);
  const rowNumbers = await page.locator('[data-order-row] .link').allInnerTexts();
  check('SF-1012 in unfulfilled list', rowNumbers.includes('SF-1012'), rowNumbers.join(','));
  // search within orders
  await page.locator('[data-orders-search]').fill('Meera');
  await page.waitForTimeout(200);
  const visibleRows = await page.locator('[data-order-row]:visible').count();
  check('orders search narrows rows', visibleRows === 1, `${visibleRows} visible`);
  await page.locator('[data-orders-search]').fill('zzzz');
  await page.waitForTimeout(200);
  check('orders no-match state visible', await page.locator('[data-orders-nomatch]').isVisible());
  await page.locator('[data-orders-search]').fill('');
  await page.waitForTimeout(200);

  // open SF-1012
  await page.locator('[data-order-row]', { hasText: 'SF-1012' }).locator('a.link').click();
  await page.waitForTimeout(800);
  check('order detail opens', /#\/orders\/\d+$/.test(page.url()), page.url());
  let detailText = await page.locator('#admin-main').innerText();
  check('detail shows SF-1012', detailText.includes('SF-1012'));
  check('detail shows alert to fulfil', /Ready to fulfil|Mark as fulfilled/.test(detailText));
  await page.screenshot({ path: OUT + '/admin-order-detail-1012.png' });

  // fulfil modal
  await page.locator('[data-action="fulfill"]').first().click();
  await page.waitForTimeout(300);
  check('fulfil modal opens', await page.locator('.modal-overlay').isVisible());
  await page.screenshot({ path: OUT + '/admin-fulfil-modal.png' });
  await page.locator('.modal-overlay input[type="text"], .modal-overlay input:not([type])').first().fill('SFTEST1012');
  await page.locator('[data-fulfill-confirm]').click();
  await page.waitForTimeout(1000);
  detailText = await page.locator('#admin-main').innerText();
  check('order fulfilled after modal', /Fulfilled/.test(detailText) && detailText.includes('SFTEST1012'), '');
  check('fulfil modal closed', (await page.locator('.modal-overlay').count()) === 0);
  const navBadge = await page.locator('[data-nav-badge="orders"]').innerText();
  check('sidebar unfulfilled badge updates', navBadge.trim() !== '' , navBadge);

  // payment select -> refunded / pending
  await page.locator('[data-payment-select]').selectOption('pending');
  await page.waitForTimeout(800);
  detailText = await page.locator('#admin-main').innerText();
  check('payment status change reflected', /Unpaid/.test(detailText));
  await page.locator('[data-action="mark-paid"]').first().click();
  await page.waitForTimeout(800);
  detailText = await page.locator('#admin-main').innerText();
  check('mark as paid works', /Paid/.test(detailText));

  // tracking
  await page.locator('[data-tracking-input]').fill('SFTEST1012X');
  await page.locator('[data-save-tracking]').click();
  await page.waitForTimeout(700);
  check('tracking saves', (await page.locator('#admin-main').innerText()).includes('SFTEST1012X'));

  // note
  await page.locator('[data-note-input]').fill('Demo internal note from browser test.');
  await page.locator('[data-save-note]').click();
  await page.waitForTimeout(700);
  const noteVal = await page.locator('[data-note-input]').inputValue();
  check('admin note saves', noteVal === 'Demo internal note from browser test.', noteVal);

  // cancel + reopen
  await page.locator('[data-action="cancel"]').first().click();
  await page.waitForTimeout(300);
  check('cancel confirm modal opens', await page.locator('.modal-overlay').isVisible());
  await page.locator('[data-confirm-ok]').click();
  await page.waitForTimeout(1000);
  detailText = await page.locator('#admin-main').innerText();
  check('order cancelled state', /Cancelled/.test(detailText) && /Reopen order/.test(detailText));
  await page.screenshot({ path: OUT + '/admin-order-cancelled.png' });
  await page.locator('[data-action="reopen"]').first().click();
  await page.waitForTimeout(300);
  check('reopen confirm modal opens', await page.locator('.modal-overlay').isVisible());
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(1000);
  detailText = await page.locator('#admin-main').innerText();
  check('order reopened', !/Reopen order/.test(detailText) && /Unfulfilled|Fulfilled/.test(detailText));

  // timeline has events
  check('timeline records changes', /Timeline/.test(detailText) && /cancelled|reopened|fulfilled/i.test(detailText));

  // customer profile link from order
  const viewProfile = page.locator('a', { hasText: 'View profile' });
  if (await viewProfile.count()) {
    await viewProfile.first().click();
    await page.waitForTimeout(900);
    check('view profile opens customer modal', await page.locator('.modal-overlay').isVisible());
    const cText = await page.locator('.modal-overlay').innerText();
    check('customer modal shows order history', /Order history/.test(cText) && /SF-1012/.test(cText));
    await page.screenshot({ path: OUT + '/admin-customer-modal.png' });
    await page.locator('.modal-overlay [data-modal-close]').last().click();
    await page.waitForTimeout(200);
  } else {
    check('view profile link present', false);
  }

  // ---------- products ----------
  await page.locator('a[data-nav="products"]').click();
  await page.waitForTimeout(800);
  check('products list loads', page.url().endsWith('#/products'));
  const prodRows = await page.locator('[data-product-row]').count();
  check('products list has 11 rows', prodRows === 11, `${prodRows}`);
  await page.locator('[data-new-product]').first().click();
  await page.waitForTimeout(400);
  check('new product modal opens', await page.locator('.modal-overlay').isVisible());
  await page.screenshot({ path: OUT + '/admin-product-modal-top.png' });
  await page.screenshot({ path: OUT + '/admin-product-modal-full.png', fullPage: false });
  const modal = page.locator('.modal-overlay');
  // submit empty -> error
  await page.locator('[data-product-save]').click();
  await page.waitForTimeout(300);
  check('product validation shows error', await page.locator('[data-product-error]').isVisible());
  const errTxt = await page.locator('[data-product-error]').innerText();
  check('product validation mentions name', /name/i.test(errTxt), errTxt);
  // fill
  await page.locator('#product-name').fill('Demo 11');
  await page.locator('#product-tagline').fill('A test fragrance for the demo catalog.');
  await page.locator('#product-mood').selectOption('Woody');
  await page.locator('#product-for-whom').selectOption('Unisex');
  await page.locator('#product-description').fill('Created during browser testing. Safe to delete.');
  await page.locator('#product-top-notes').fill('Bergamot');
  await page.locator('#product-heart-notes').fill('Rose');
  await page.locator('#product-base-notes').fill('Cedar');
  // scroll modal body
  await modal.locator('.modal-body').evaluate((el) => { el.scrollTop = el.scrollHeight / 2; });
  await page.screenshot({ path: OUT + '/admin-product-modal-mid.png' });
  await page.locator('[data-product-save]').click();
  await page.waitForTimeout(1200);
  check('product modal closes after create', (await page.locator('.modal-overlay').count()) === 0);
  let prodText = await page.locator('#admin-main').innerText();
  check('created product appears in list', prodText.includes('Demo 11'));
  let newRow = page.locator('[data-product-row]', { hasText: 'Demo 11' });
  check('new product row present', (await newRow.count()) === 1);

  // edit new product
  await newRow.locator('[data-edit-product]').click();
  await page.waitForTimeout(400);
  check('edit modal opens with name', (await page.locator('#product-name').inputValue()) === 'Demo 11');
  await page.locator('#product-name').fill('Demo 11 Edited');
  // add variant
  await page.locator('[data-add-variant]').click();
  await page.waitForTimeout(150);
  const vRows = page.locator('[data-variant-row]');
  const vCount = await vRows.count();
  check('variant added', vCount === 3, `${vCount}`);
  const lastRow = vRows.nth(2);
  await lastRow.locator('[data-variant-field="label"]').fill('10 ml');
  await lastRow.locator('[data-variant-field="ml"]').fill('10');
  await lastRow.locator('[data-variant-field="price"]').fill('199');
  await lastRow.locator('[data-variant-field="stock"]').fill('5');
  // remove one variant
  await vRows.nth(1).locator('[data-remove-variant]').click();
  check('variant removed', (await vRows.count()) === 2, `${await vRows.count()}`);
  // mark as draft
  await page.locator('#product-status').selectOption('draft');
  await page.locator('[data-product-save]').click();
  await page.waitForTimeout(1200);
  prodText = await page.locator('#admin-main').innerText();
  check('edited product name shows', prodText.includes('Demo 11 Edited'));
  newRow = page.locator('[data-product-row]', { hasText: 'Demo 11 Edited' });
  check('draft badge shown on row', (await newRow.innerText()).includes('Draft'));
  // draft tab
  await page.locator('.filter-tab', { hasText: 'Drafts' }).click();
  await page.waitForTimeout(700);
  check('drafts tab shows new draft', (await page.locator('[data-product-row]').count()) === 1);
  // storefront 404 for draft product
  const draftSlug = await newRow.locator('[data-product-row]').getAttribute('data-href').catch(() => null);
  // edit and delete
  await page.locator('[data-product-row] [data-edit-product]').click();
  await page.waitForTimeout(400);
  await page.locator('[data-product-delete]').click();
  await page.waitForTimeout(300);
  check('delete confirm modal opens', (await page.locator('.modal-overlay').count()) === 2);
  await page.screenshot({ path: OUT + '/admin-product-delete-confirm.png' });
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(1200);
  check('product deleted (modal closed)', (await page.locator('.modal-overlay').count()) === 0);
  check('draft list empty again', (await page.locator('[data-product-row]').count()) === 0);

  // back to all
  await page.locator('.filter-tab', { hasText: 'All' }).click();
  await page.waitForTimeout(600);
  check('all tab shows 11 products again', (await page.locator('[data-product-row]').count()) === 11, `${await page.locator('[data-product-row]').count()}`);

  // edit seeded product (Demo 1) open via hash edit param
  await page.evaluate(() => { window.location.hash = '#/products?edit=1'; });
  await page.waitForTimeout(1000);
  check('edit URL param opens modal', await page.locator('.modal-overlay').isVisible());
  const editName = await page.locator('#product-name').inputValue();
  check('edit modal shows Demo 1', editName === 'Demo 1', editName);
  check('variant rows preloaded', (await page.locator('[data-variant-row]').count()) === 2);
  await page.screenshot({ path: OUT + '/admin-product-edit.png' });
  await page.locator('.modal-overlay .modal-close').click();
  await page.waitForTimeout(300);

  // ---------- customers page ----------
  await page.locator('a[data-nav="customers"]').click();
  await page.waitForTimeout(800);
  check('customers list loads', page.url().endsWith('#/customers'));
  const custRows = await page.locator('[data-customer-row]').count();
  check('customers rows present', custRows >= 12, `${custRows}`);
  await page.locator('[data-customers-search]').fill('Meera');
  await page.waitForTimeout(200);
  check('customer search narrows', (await page.locator('[data-customer-row]:visible').count()) === 1);
  await page.locator('[data-customer-row]:visible [data-open-customer]').click();
  await page.waitForTimeout(300);
  check('customer modal opens', await page.locator('.modal-overlay').isVisible());
  check('customer modal has order history', /Order history/.test(await page.locator('.modal-overlay').innerText()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  check('customer modal closes on Escape', (await page.locator('.modal-overlay').count()) === 0);
  await page.locator('[data-customers-search]').fill('');
  await page.locator('.filter-tab', { hasText: 'Registered' }).click();
  await page.waitForTimeout(700);
  check('registered filter shows 1 customer', (await page.locator('[data-customer-row]').count()) === 1);
  await page.screenshot({ path: OUT + '/admin-customers-registered.png' });
  // deep-link open
  await page.evaluate(() => { window.location.hash = '#/customers?open=demo%40senfluve.com'; });
  await page.waitForTimeout(900);
  check('customer deep link opens modal', await page.locator('.modal-overlay').isVisible());
  const custModalText = await page.locator('.modal-overlay').innerText();
  check('customer modal shows Aarav + orders', custModalText.includes('Aarav Kulkarni') && custModalText.includes('SF-1010'));
  await page.locator('.modal-overlay [data-modal-close]').last().click();
  await page.waitForTimeout(200);

  // ---------- reviews ----------
  await page.locator('a[data-nav="reviews"]').click();
  await page.waitForTimeout(800);
  check('reviews list loads', page.url().endsWith('#/reviews'));
  check('9 seeded reviews', (await page.locator('[data-review-item]').count()) === 9, `${await page.locator('[data-review-item]').count()}`);
  await page.locator('[data-new-review]').click();
  await page.waitForTimeout(400);
  check('review modal opens', await page.locator('.modal-overlay').isVisible());
  await page.locator('[data-review-save]').click();
  await page.waitForTimeout(200);
  check('review validation rejects empty author', /Reviewer name/.test(await page.locator('[data-review-error]').innerText()));
  await page.locator('#review-author').fill('Test Reviewer');
  await page.locator('#review-location').fill('Pune');
  await page.locator('#review-product').selectOption({ index: 1 });
  await page.locator('#review-rating').selectOption('4');
  await page.locator('#review-title').fill('Lovely demo scent');
  await page.locator('#review-body').fill('This is a test review created through the admin panel browser test.');
  await page.locator('#review-featured').check();
  await page.screenshot({ path: OUT + '/admin-review-modal.png' });
  await page.locator('[data-review-save]').click();
  await page.waitForTimeout(900);
  check('review modal closes', (await page.locator('.modal-overlay').count()) === 0);
  check('10 reviews after create', (await page.locator('[data-review-item]').count()) === 10, `${await page.locator('[data-review-item]').count()}`);
  let newReview = page.locator('[data-review-item]', { hasText: 'Test Reviewer' });
  check('new review visible', (await newReview.count()) === 1);
  await newReview.locator('[data-review-toggle-status]').click();
  await page.waitForTimeout(800);
  newReview = page.locator('[data-review-item]', { hasText: 'Test Reviewer' });
  check('review unpublished -> Hidden badge', /Hidden/.test(await newReview.innerText()));
  await page.locator('.filter-tab', { hasText: 'Hidden' }).click();
  await page.waitForTimeout(700);
  check('hidden filter shows 1', (await page.locator('[data-review-item]').count()) === 1);
  newReview = page.locator('[data-review-item]', { hasText: 'Test Reviewer' });
  await newReview.locator('[data-review-toggle-status]').click();
  await page.waitForTimeout(700);
  check('published again and removed from hidden filter', (await page.locator('[data-review-item]').count()) === 0);
  await page.locator('.filter-tab', { hasText: 'All' }).click();
  await page.waitForTimeout(700);
  newReview = page.locator('[data-review-item]', { hasText: 'Test Reviewer' });
  await newReview.locator('[data-review-edit]').click();
  await page.waitForTimeout(400);
  check('edit review modal has no author field', (await page.locator('#review-author').count()) === 0);
  await page.locator('#review-rating').selectOption('5');
  await page.locator('#review-title').fill('Lovely demo scent — edited');
  await page.locator('[data-review-save]').click();
  await page.waitForTimeout(800);
  newReview = page.locator('[data-review-item]', { hasText: 'Test Reviewer' });
  check('review edit saved', (await newReview.innerText()).includes('edited'));
  await newReview.locator('[data-review-delete]').click();
  await page.waitForTimeout(300);
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(900);
  check('review deleted -> back to 9', (await page.locator('[data-review-item]').count()) === 9, `${await page.locator('[data-review-item]').count()}`);

  // ---------- messages ----------
  await page.locator('a[data-nav="messages"]').click();
  await page.waitForTimeout(800);
  check('messages list loads (2 seeded)', (await page.locator('[data-message-item]').count()) === 2, `${await page.locator('[data-message-item]').count()}`);
  const msg1 = page.locator('[data-message-item]').first();
  await msg1.locator('[data-msg-status="read"]').click();
  await page.waitForTimeout(800);
  check('message marked read', /Read/.test(await page.locator('[data-message-item]').first().innerText()));
  await page.locator('[data-message-item]').first().locator('[data-msg-status="closed"]').click();
  await page.waitForTimeout(800);
  check('message closed', /Closed/.test(await page.locator('[data-message-item]').first().innerText()));
  await page.locator('[data-message-item]').first().locator('[data-msg-status="new"]').click();
  await page.waitForTimeout(800);
  check('message reopened as new', /New/.test(await page.locator('[data-message-item]').first().innerText()));
  const badgeBefore = await page.locator('[data-nav-badge="messages"]').innerText();
  await page.locator('[data-message-item]').first().locator('[data-msg-delete]').click();
  await page.waitForTimeout(300);
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(900);
  check('message deleted -> 1 left', (await page.locator('[data-message-item]').count()) === 1);
  const badgeAfter = await page.locator('[data-nav-badge="messages"]').innerText();
  check('messages nav badge updated', badgeAfter !== badgeBefore || badgeAfter === '0', `${badgeBefore} -> ${badgeAfter}`);

  // ---------- subscribers ----------
  await page.locator('a[data-nav="subscribers"]').click();
  await page.waitForTimeout(800);
  check('subscribers list loads (6 seeded)', (await page.locator('[data-subscriber-row]').count()) === 6, `${await page.locator('[data-subscriber-row]').count()}`);
  await page.locator('[data-subs-search]').fill('example.com');
  await page.waitForTimeout(200);
  const shownSubs = await page.locator('[data-subscriber-row]:visible').count();
  check('subscriber search filters', shownSubs === 6, `${shownSubs} visible`);
  await page.locator('[data-subs-search]').fill('zzzz');
  await page.waitForTimeout(200);
  check('subscriber no-match visible', await page.locator('[data-subs-nomatch]').isVisible());
  await page.locator('[data-subs-search]').fill('');
  await page.waitForTimeout(200);
  const firstSubEmail = await page.locator('[data-subscriber-row]').first().getAttribute('data-search');
  await page.locator('[data-subscriber-row]').first().locator('[data-delete-subscriber]').click();
  await page.waitForTimeout(300);
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(900);
  check('subscriber removed -> 5 left', (await page.locator('[data-subscriber-row]').count()) === 5, `${await page.locator('[data-subscriber-row]').count()}`);
  await page.screenshot({ path: OUT + '/admin-subscribers.png' });

  // ---------- settings ----------
  await page.locator('a[data-nav="settings"]').click();
  await page.waitForTimeout(900);
  check('settings page loads', page.url().endsWith('#/settings'));
  check('settings clean status', /All changes saved/.test(await page.locator('[data-save-status]').innerText()));
  const origTagline = await page.locator('#set-tagline').inputValue();
  await page.locator('#set-tagline').fill(origTagline + ' Edited');
  await page.waitForTimeout(150);
  check('settings dirty status', /Unsaved changes/.test(await page.locator('[data-save-status]').innerText()));
  check('discard enabled when dirty', !(await page.locator('[data-discard]').isDisabled()));
  // validation: founder story too short
  const origStory = await page.locator('#set-founder-story').inputValue();
  await page.locator('#set-founder-story').fill('Too short');
  await page.locator('[data-save-settings]').click();
  await page.waitForTimeout(300);
  check('settings validation shows error', await page.locator('[data-settings-error]').isVisible());
  check('settings not saved on invalid', /Unsaved changes/.test(await page.locator('[data-save-status]').innerText()));
  await page.locator('#set-founder-story').fill(origStory);
  // add announcement
  const annBefore = await page.locator('[data-announcement-row]').count();
  await page.locator('[data-add-announcement]').click();
  await page.waitForTimeout(150);
  check('announcement row added', (await page.locator('[data-announcement-row]').count()) === annBefore + 1);
  await page.locator('[data-announcement-row]').last().locator('[data-announcement-input]').fill('Browser test announcement');
  // add slide
  const slidesBefore = await page.locator('[data-slide-card]').count();
  await page.locator('[data-add-slide]').click();
  await page.waitForTimeout(200);
  check('slide card added', (await page.locator('[data-slide-card]').count()) === slidesBefore + 1, `${slidesBefore} -> ${await page.locator('[data-slide-card]').count()}`);
  const newSlide = page.locator('[data-slide-card]').last();
  await newSlide.locator('[data-slide-field="title"]').fill('Browser test slide');
  await newSlide.locator('[data-slide-field="eyebrow"]').fill('Testing');
  await newSlide.locator('[data-slide-field="theme"]').selectOption('dark');
  await page.waitForTimeout(150);
  check('slide summary updates', /Browser test slide/.test(await newSlide.locator('[data-slide-summary]').innerText()), await newSlide.locator('[data-slide-summary]').innerText());
  await page.screenshot({ path: OUT + '/admin-settings-slides.png' });
  // save
  await page.locator('[data-save-settings]').click();
  await page.waitForTimeout(1200);
  check('settings saved -> clean status', /All changes saved/.test(await page.locator('[data-save-status]').innerText()));
  check('error banner hidden after save', !(await page.locator('[data-settings-error]').isVisible()));
  // reload page and check persisted
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#set-tagline');
  check('tagline persisted after reload', (await page.locator('#set-tagline').inputValue()) === origTagline + ' Edited', await page.locator('#set-tagline').inputValue());
  check('announcement persisted', (await page.locator('[data-announcement-row]').count()) === annBefore + 1);
  check('slide persisted', (await page.locator('[data-slide-card]').count()) === slidesBefore + 1);
  // storefront reflects tagline + announcement + hero slide
  const home = await context.newPage();
  await home.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  const homeHtml = await home.content();
  check('storefront shows saved tagline', homeHtml.includes(origTagline + ' Edited'));
  check('storefront shows new announcement', homeHtml.includes('Browser test announcement'));
  check('storefront shows new hero slide', homeHtml.includes('Browser test slide'));
  await home.screenshot({ path: OUT + '/storefront-after-settings.png' });
  await home.close();
  // restore settings: remove slide + ann + tagline -> save
  await page.locator('[data-slide-card]').last().locator('summary').click();
  await page.waitForTimeout(150);
  await page.locator('[data-slide-card]').last().locator('[data-remove-slide]').click();
  await page.waitForTimeout(150);
  await page.locator('[data-announcement-row]').last().locator('[data-remove-announcement]').click();
  await page.waitForTimeout(150);
  await page.locator('#set-tagline').fill(origTagline);
  await page.locator('[data-save-settings]').click();
  await page.waitForTimeout(1200);
  check('settings restored', (await page.locator('[data-slide-card]').count()) === slidesBefore && (await page.locator('[data-announcement-row]').count()) === annBefore);
  // discard flow
  await page.locator('#set-tagline').fill('Discard me');
  await page.locator('[data-discard]').click();
  await page.waitForTimeout(300);
  await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(300);
  check('discard reverts field', (await page.locator('#set-tagline').inputValue()) === origTagline);

  // ---------- logout ----------
  await page.locator('[data-logout]').first().click();
  await page.waitForTimeout(300);
  if (await page.locator('.modal-overlay [data-confirm-ok]').count()) await page.locator('.modal-overlay [data-confirm-ok]').click();
  await page.waitForTimeout(900);
  check('logout returns to login', (await page.locator('#login-form').count()) === 1);
  await page.screenshot({ path: OUT + '/admin-login-out.png' });
  // login again works
  await page.locator('#fill-demo').click();
  await page.locator('#login-form button[type="submit"]').click();
  await page.waitForSelector('.admin-shell', { timeout: 8000 });
  check('can sign in again after logout', (await page.locator('.admin-shell').count()) === 1);

  console.log('\nConsole errors:', errors.length ? errors.join('\n') : 'none');
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) console.log('FAILED:\n' + failed.map((f) => ' - ' + f.name + (f.detail ? ' — ' + f.detail : '')).join('\n'));
  await browser.close();
  process.exit(failed.length ? 2 : 0);
})().catch((err) => {
  console.error('SCRIPT ERROR', err);
  process.exit(1);
});
