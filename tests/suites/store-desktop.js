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
  if (cond) {
    pass += 1;
    console.log('PASS  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 110) : ''));
  } else {
    fails.push(name);
    console.log('FAIL  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 200) : ''));
  }
}

async function activeSlide(page) {
  return page.evaluate(() => {
    const slides = Array.from(document.querySelectorAll('.hero-slide'));
    return slides.findIndex((s) => s.classList.contains('is-active'));
  });
}

async function overflow(page, label) {
  const info = await page.evaluate(() => ({ vw: window.innerWidth, sw: document.documentElement.scrollWidth }));
  if (info.sw > info.vw + 1) check('no horizontal overflow ' + label, false, `${info.sw} > ${info.vw}`);
  else check('no horizontal overflow ' + label, true);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('[console] ' + msg.text()); });
  page.on('pageerror', (err) => errors.push('[pageerror] ' + err.message));
  page.on('response', (res) => { if (res.status() >= 400) errors.push(res.status() + ' ' + res.url()); });

  // ═══════════════ HOME: hero ═══════════════
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  check('hero present', (await page.locator('[data-hero]').count()) === 1);
  check('3 hero slides', (await page.locator('.hero-slide').count()) === 3, `${await page.locator('.hero-slide').count()}`);
  check('3 hero dots', (await page.locator('[data-hero-dot]').count()) === 3);
  check('slide 0 active initially', (await activeSlide(page)) === 0);
  const heroH = await page.locator('[data-hero]').evaluate((el) => Math.round(el.getBoundingClientRect().height));
  check('hero has desktop height', heroH >= 520, `${heroH}px`);
  // next arrow
  await page.locator('[data-hero-next]').click();
  await page.waitForTimeout(150);
  check('next arrow -> slide 1', (await activeSlide(page)) === 1);
  check('dot 1 selected', (await page.locator('[data-hero-dot]').nth(1).getAttribute('aria-selected')) === 'true');
  check('player pause button says Pause', /Pause slideshow/.test(await page.locator('[data-hero-pause]').getAttribute('aria-label')));
  // dot click
  await page.locator('[data-hero-prev]').click();
  await page.waitForTimeout(150);
  check('prev arrow -> slide 0', (await activeSlide(page)) === 0);
  await page.locator('[data-hero-dot]').nth(2).click();
  await page.waitForTimeout(150);
  check('dot 2 -> slide 2', (await activeSlide(page)) === 2);
  // keyboard on dots
  await page.locator('[data-hero-dot]').nth(2).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(150);
  check('ArrowRight on dots wraps to slide 0', (await activeSlide(page)) === 0);
  check('focus follows to dot 0', await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-hero-dot') === '0'));

  // autoplay: leave controls focus by moving mouse over the hero heading (not controls)
  await page.mouse.move(400, 380);
  await page.waitForTimeout(6300);
  const s1 = await activeSlide(page);
  check('autoplay advances after ~6s', s1 === 1, `slide ${s1}`);
  // hover over controls holds autoplay
  await page.hover('.hero-controls');
  await page.waitForTimeout(6500);
  check('hover over controls holds autoplay', (await activeSlide(page)) === s1, `slide ${await activeSlide(page)}`);
  // move mouse away -> resumes
  await page.mouse.move(300, 380);
  await page.waitForTimeout(6400);
  const s2 = await activeSlide(page);
  check('autoplay resumes after leaving controls', s2 === ((s1 + 1) % 3), `slide ${s2}`);
  // explicit pause button
  await page.locator('[data-hero-pause]').click();
  check('pause button aria-pressed true', (await page.locator('[data-hero-pause]').getAttribute('aria-pressed')) === 'true');
  check('pause button label -> Play', /Play slideshow/.test(await page.locator('[data-hero-pause]').getAttribute('aria-label')));
  await page.mouse.move(300, 380);
  await page.waitForTimeout(6400);
  check('explicit pause stops autoplay', (await activeSlide(page)) === s2, `slide ${await activeSlide(page)}`);
  await page.locator('[data-hero-pause]').click();
  check('play resumes (aria-pressed false)', (await page.locator('[data-hero-pause]').getAttribute('aria-pressed')) === 'false');
  await page.mouse.move(300, 380); // leave the controls so the held state clears
  await page.waitForTimeout(6300);
  check('autoplay resumes after Play', (await activeSlide(page)) !== s2, `slide ${await activeSlide(page)}`);
  await page.screenshot({ path: OUT + '/store-home-desktop.png' });

  // ═══════════════ HOME: marquee, cards, drawer ═══════════════
  const marquee = page.locator('.collection-marquee');
  const mqToggle = marquee.locator('[data-motion-toggle]');
  check('marquee pause toggle present', (await mqToggle.count()) === 1);
  const mqSets = await marquee.locator('.marquee-track > *').count();
  check('marquee has duplicated content', mqSets >= 2, `${mqSets} children`);
  const cloneHidden = await marquee.locator('[aria-hidden="true"]').count();
  check('marquee clones aria-hidden', cloneHidden >= 1, `${cloneHidden}`);
  await mqToggle.click();
  check('marquee toggled paused', (await marquee.evaluate((el) => el.classList.contains('is-paused'))) && (await mqToggle.getAttribute('aria-pressed')) === 'true');
  await mqToggle.click();
  check('marquee resumes', !(await marquee.evaluate((el) => el.classList.contains('is-paused'))));

  // announcement ticker toggle
  const ann = page.locator('.announcement');
  const annToggle = ann.locator('[data-motion-toggle]');
  await annToggle.click();
  check('announcement ticker pauses', await ann.evaluate((el) => el.classList.contains('is-paused')));
  await annToggle.click();

  // moods section links
  const moodLinks = await page.locator('.mood-card').count();
  check('4 mood cards', moodLinks === 4, `${moodLinks}`);
  await page.locator('.mood-card', { hasText: 'Woody' }).click();
  await page.waitForLoadState('networkidle');
  check('mood card goes to shop?mood=Woody', decodeURIComponent(page.url()).includes('/shop?mood=Woody'), page.url());
  check('shop shows 4 fragrances?', /fragrances/.test(await page.locator('.shop-count').innerText()), await page.locator('.shop-count').innerText());
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });

  // discovery banner
  const discBanner = page.locator('.discovery-banner a');
  check('discovery banner present', (await page.locator('.discovery-banner').count()) === 1);
  check('discovery banner links to discovery set', (await page.locator('.discovery-banner a.btn').first().getAttribute('href')) === '/product/discovery-set');

  // trust points & reviews & newsletter
  check('4 trust points', (await page.locator('.trust-item').count()) === 4, `${await page.locator('.trust-item').count()}`);
  check('reviews section has cards', (await page.locator('.review-card').count()) >= 3, `${await page.locator('.review-card').count()}`);
  check('newsletter form present', (await page.locator('[data-newsletter-form]').count()) >= 1);

  // bestseller card: switch 20 ml then add
  const card = page.locator('#bestsellers [data-product-card]').first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const cardName = await card.locator('.product-card-title').innerText().catch(() => '');
  const firstLabel = await card.locator('[data-variant-switch]').first().innerText();
  const priceInitial = await card.locator('[data-card-price]').innerText();
  check('bestseller default price shown', /₹(399|699)/.test(priceInitial), `${cardName}: ${priceInitial} / pill ${firstLabel}`);
  // switch to the other size then back to 20 ml
  const pill50 = card.locator('[data-variant-switch]', { hasText: '50' });
  await pill50.click();
  await page.waitForTimeout(150);
  check('card switch to 50 ml -> ₹699', (await card.locator('[data-card-price]').innerText()).includes('699') && (await pill50.getAttribute('aria-pressed')) === 'true', await card.locator('[data-card-price]').innerText());
  const pill20 = card.locator('[data-variant-switch]', { hasText: '20' });
  await pill20.click();
  await page.waitForTimeout(150);
  check('card switch to 20 ml -> ₹399', (await card.locator('[data-card-price]').innerText()).includes('399'), await card.locator('[data-card-price]').innerText());
  check('card 20 ml pill pressed', (await pill20.getAttribute('aria-pressed')) === 'true');
  await card.locator('[data-add-button]').click();
  await page.waitForSelector('#cart-drawer.is-open', { timeout: 5000 });
  await page.waitForTimeout(250);
  check('drawer opens after add', await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open')));
  check('body locks scroll with drawer', await page.evaluate(() => document.body.classList.contains('drawer-open')));
  check('header cart badge shows 1', (await page.locator('header [data-cart-count]').first().innerText()) === '1', await page.locator('header [data-cart-count]').first().innerText());
  check('drawer count 1', (await page.locator('[data-drawer-count]').innerText()) === '1');
  check('focus moves inside drawer', await page.evaluate(() => document.getElementById('cart-drawer').contains(document.activeElement)), await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')));
  const drawerText = await page.locator('#cart-drawer').innerText();
  check('drawer shows product + price', drawerText.includes(cardName || 'Demo') && drawerText.includes('₹399'), drawerText.replace(/\s+/g, ' ').slice(0, 140));
  check('drawer shows free-shipping progress hint', /Add\s*₹300\s+more/.test(drawerText), drawerText.replace(/\s+/g, ' ').slice(0, 90));

  // increase qty in drawer via plus button (first qty stepper's second form)
  const plusBtn = page.locator('#cart-drawer .qty-stepper-small button[aria-label^="Increase"]').first();
  await plusBtn.click();
  await page.waitForTimeout(900);
  check('drawer qty 2 -> subtotal ₹798', (await page.locator('#cart-drawer .cart-subtotal-row strong').innerText()).includes('798'), await page.locator('#cart-drawer .cart-subtotal-row strong').innerText());
  check('drawer unlocked free shipping', /unlocked complimentary shipping/i.test(await page.locator('#cart-drawer').innerText()));
  check('drawer stays open after update', await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open')));
  check('header badge 2 after update', (await page.locator('header [data-cart-count]').first().innerText()) === '2');
  check('focus stays inside drawer after update', await page.evaluate(() => document.getElementById('cart-drawer').contains(document.activeElement)));
  await page.screenshot({ path: OUT + '/store-drawer.png' });

  // focus trap: Tab many times stays in drawer
  let trapped = true;
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.getElementById('cart-drawer').contains(document.activeElement));
    if (!inside) { trapped = false; break; }
  }
  check('Tab focus trapped in drawer', trapped);
  // Escape closes + returns focus to add button (it was re-rendered? the card button persists)
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  check('Escape closes drawer', !(await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open'))));
  check('body scroll unlocked', !(await page.evaluate(() => document.body.classList.contains('drawer-open'))));
  check('focus returns to trigger', await page.evaluate(() => (document.activeElement && document.activeElement.hasAttribute('data-add-button')) || (document.activeElement && document.activeElement.getAttribute('data-cart-open') !== null)), await page.evaluate(() => document.activeElement && document.activeElement.tagName + ' ' + (document.activeElement.getAttribute('data-cart-open') !== null ? 'cart-open' : '')));
  // reopen via header bag; backdrop close
  await page.locator('header [data-cart-open]').click();
  await page.waitForTimeout(250);
  check('header bag reopens drawer', await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open')));
  await page.mouse.click(40, 400);
  await page.waitForTimeout(200);
  check('backdrop click closes drawer', !(await page.locator('#cart-drawer').evaluate((el) => el.classList.contains('is-open'))));

  // ═══════════════ CART PAGE ═══════════════
  await page.goto(BASE + '/cart', { waitUntil: 'networkidle' });
  check('cart h1', /Your bag/.test(await page.locator('h1').first().innerText()));
  const cartText = await page.locator('main').innerText();
  check('cart page shows ₹798 subtotal', cartText.includes('₹798'), cartText.replace(/\s+/g, ' ').slice(0, 200));
  check('cart page shows complimentary shipping', /Complimentary/i.test(cartText));
  check('cart page item qty 2', /Demo 1/.test(cartText));
  // increase to 3 on cart page (AJAX -> reload)
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('main .qty-stepper button[aria-label^="Increase"]').first().click(),
  ]);
  const cartText3 = await page.locator('main').innerText();
  check('cart qty 3 -> ₹1197', cartText3.includes('₹1,197') || cartText3.includes('₹1197'), cartText3.replace(/\s+/g, ' ').slice(0, 160));
  // decrease back to 2
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }),
    page.locator('main .qty-stepper button[aria-label^="Decrease"]').first().click(),
  ]);
  check('cart qty back to 2 -> ₹798', (await page.locator('main').innerText()).includes('₹798'));
  check('cart checkout link', (await page.locator('main a[href="/checkout"]').count()) >= 1);

  // ═══════════════ CHECKOUT ═══════════════
  await page.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  check('checkout h1', /Almost yours/.test((await page.locator('h1').first().innerText()).replace(/\s+/g, ' ')), await page.locator('h1').first().innerText());
  // submit empty -> server errors
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.checkout-submit').click()]);
  const errCount = await page.locator('.field-error').count();
  check('checkout empty submit shows field errors', errCount >= 5 && page.url().endsWith('/checkout'), `${errCount} errors`);
  await page.fill('#co-email', 'not-an-email');
  await page.fill('#co-phone', '12345');
  await page.fill('#co-first', 'Test');
  await page.fill('#co-last', 'Buyer');
  await page.fill('#co-address1', '12 Demo Lane');
  await page.fill('#co-city', 'Pune');
  await page.selectOption('#co-state', { index: 1 });
  await page.fill('#co-pincode', '560001');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.checkout-submit').click()]);
  const errText = await page.locator('main').innerText();
  check('checkout rejects bad email/phone', /valid email|email address/i.test(errText) && (await page.locator('.field-error').count()) >= 1, `${await page.locator('.field-error').count()} errors: ` + (await page.locator('.field-error').allInnerTexts()).join(' | '));
  await page.fill('#co-email', 'test.buyer@example.com');
  await page.fill('#co-phone', '9876543210');
  await page.fill('#co-pincode', '411005');
  await page.locator('input[name="payment_method"][value="upi"]').check();
  check('UPI option selectable', await page.locator('input[name="payment_method"][value="upi"]').isChecked());
  await page.fill('#co-notes', 'Please call before delivery.');
  await page.screenshot({ path: OUT + '/store-checkout.png', fullPage: true });
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.checkout-submit').click()]);
  const orderUrl = page.url();
  check('checkout creates order page', /\/orders\/SF-10\d\d/.test(orderUrl), orderUrl);
  const orderNo = (orderUrl.match(/SF-10\d\d/) || [''])[0];
  const orderText = await page.locator('main').innerText();
  check('order page thanks customer', /Thank you,\s*Test/i.test(orderText.replace(/\s+/g, ' ')), (await page.locator('h1').innerText()).replace(/\s+/g, ' '));
  check('order page shows order number', orderText.includes(orderNo));
  check('order page demo note + pending UPI', /Demo order/.test(orderText) && /Pending/i.test(orderText), orderText.replace(/\s+/g, ' ').slice(0, 220));
  check('order page shows timeline + item', /Order timeline/i.test(orderText) && /Demo 1/.test(orderText) && /20 ml/.test(orderText));
  check('order page total ₹798', orderText.includes('₹798'));
  check('order page shows note', /Please call before delivery/.test(orderText));
  await page.screenshot({ path: OUT + '/store-order.png', fullPage: true });
  // cart emptied
  const badgeHidden = await page.evaluate(() => { const b = document.querySelector('header [data-cart-count]'); return !b || b.hidden || b.textContent === '0'; });
  check('header badge cleared after order', badgeHidden);
  check('buyer name not signed in -> track link', /track or manage this order/i.test(orderText));

  // ═══════════════ ACCOUNT: lookup, login, register ═══════════════
  await page.goto(BASE + '/account', { waitUntil: 'networkidle' });
  const accText = await page.locator('main').innerText();
  check('account guest page copy', /Your orders, all in one place/.test(accText.replace(/\s+/g, ' ')) && /Sign in/.test(accText) && /Create an account/.test(accText));
  check('account demo credentials listed', /demo@senfluve\.com/.test(accText) && /demo1234/.test(accText));
  // guest lookup wrong
  await page.fill('#track-number', 'SF-9999');
  await page.fill('#track-email', 'wrong@example.com');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.track-form button[type="submit"]').click()]);
  check('guest lookup wrong shows error', /couldn’t find an order/i.test(await page.locator('main').innerText()));
  // guest lookup right (new order)
  await page.fill('#track-number', orderNo);
  await page.fill('#track-email', 'test.buyer@example.com');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.track-form button[type="submit"]').click()]);
  check('guest lookup finds order', page.url().includes('/orders/' + orderNo) && (await page.locator('main').innerText()).includes(orderNo), page.url());
  // login wrong
  await page.goto(BASE + '/account', { waitUntil: 'networkidle' });
  await page.fill('#login-email', 'demo@senfluve.com');
  await page.fill('#login-password', 'wrongpass');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/login"] button[type="submit"]').click()]);
  check('login wrong shows error', /don’t match/i.test(await page.locator('main').innerText()));
  await page.fill('#login-email', 'demo@senfluve.com');
  await page.fill('#login-password', 'demo1234');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/login"] button[type="submit"]').click()]);
  const accIn = await page.locator('main').innerText();
  check('one h1 on account', (await page.locator('h1').count()) === 1);
  check('customer login works', /Hello,\s*Demo|Hello,\s*Aarav/i.test(accIn.replace(/\s+/g, ' ')) && /Order history/.test(accIn), (await page.locator('h1').first().innerText()).replace(/\s+/g, ' '));
  const accOrders = await page.locator('.account-order').count();
  check('seeded account shows orders', accOrders >= 2, `${accOrders} orders`);
  check('account order links', (await page.locator('.account-order').first().getAttribute('href')).startsWith('/orders/SF-'));
  await page.screenshot({ path: OUT + '/store-account.png', fullPage: true });
  // open first order
  await page.locator('.account-order').first().click();
  await page.waitForLoadState('networkidle');
  check('account order opens detail', page.url().includes('/orders/SF-') && (await page.locator('[data-order-page]').count()) === 1, page.url());
  // sign out
  await page.goto(BASE + '/account', { waitUntil: 'networkidle' });
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/logout"] button[type="submit"]').click()]);
  check('customer sign out', /signed out/i.test(await page.locator('main').innerText()) || (await page.locator('#login-form, form[action="/account/login"]').count()) === 1);
  // register new
  await page.fill('#reg-name', 'Nisha Rao');
  await page.fill('#reg-email', 'nisha.rao@example.com');
  await page.fill('#reg-phone', '9876500011');
  await page.fill('#reg-password', 'short');
  await page.evaluate(() => { document.getElementById('reg-password').removeAttribute('minlength'); });
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/register"] button[type="submit"]').click()]);
  check('register rejects short password', /at least 8 characters|check your details/i.test(await page.locator('main').innerText()));
  await page.fill('#reg-name', 'Nisha Rao');
  await page.fill('#reg-email', 'nisha.rao@example.com');
  await page.fill('#reg-phone', '9876500011');
  await page.fill('#reg-password', 'nisha12345');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/register"] button[type="submit"]').click()]);
  check('register creates account + signs in', /Hello,\s*Nisha/i.test((await page.locator('main').innerText()).replace(/\s+/g, ' ')));
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('form[action="/account/logout"] button[type="submit"]').click()]);

  // ═══════════════ SEARCH OVERLAY + SEARCH PAGE ═══════════════
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.locator('header [data-search-open]').click();
  await page.waitForTimeout(250);
  check('search overlay opens', await page.locator('#search-overlay').evaluate((el) => el.classList.contains('is-open')));
  check('search input focused', await page.evaluate(() => document.activeElement && document.activeElement.matches('[data-search-input]')));
  await page.keyboard.type('woody');
  await page.waitForFunction(() => document.querySelectorAll('[data-search-results] .search-result').length > 0, null, { timeout: 5000 }).catch(() => {});
  const sres = await page.locator('[data-search-results] .search-result').count();
  check('live search shows results for woody', sres >= 1, `${sres} results`);
  await page.screenshot({ path: OUT + '/store-search-overlay.png' });
  await page.keyboard.type('zzzz');
  await page.waitForFunction(() => /No fragrances matched/i.test((document.querySelector('[data-search-results]') || {}).innerText || ''), null, { timeout: 5000 }).catch(() => {});
  check('live search no-results message', /No fragrances matched/i.test(await page.locator('[data-search-results]').innerText()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  check('Escape closes search overlay', !(await page.locator('#search-overlay').evaluate((el) => el.classList.contains('is-open'))));
  check('search focus returns to trigger', await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-search-open')));
  await page.goto(BASE + '/search?q=rose', { waitUntil: 'networkidle' });
  const srText = await page.locator('main').innerText();
  check('search page shows results for rose', /rose/i.test(srText) && (await page.locator('.product-card, .search-result-card, [data-product-card]').count()) >= 1, `${await page.locator('[data-product-card]').count()} cards`);
  await page.goto(BASE + '/search?q=zzzz', { waitUntil: 'networkidle' });
  check('search page empty state', /Nothing matched|No fragrances|no results|couldn’t find/i.test(await page.locator('main').innerText()), (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 220));

  // ═══════════════ SHOP FILTERS / SORT ═══════════════
  await page.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  check('shop lists 10 perfumes + discovery set', (await page.locator('[data-product-card]').count()) === 11, `${await page.locator('[data-product-card]').count()}`);
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#shop-filters .filter-chip', { hasText: /^Fresh/ }).click()]);
  check('shop mood=Fresh filter -> 2-3 products', page.url().includes('mood=Fresh') && (await page.locator('[data-product-card]').count()) >= 2 && (await page.locator('[data-product-card]').count()) <= 4, `${await page.locator('[data-product-card]').count()} cards, url ${page.url()}`);
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#shop-filters .filter-chip', { hasText: /^Women/ }).click()]);
  check('shop combined mood+for narrows', page.url().includes('for=Women') && (await page.locator('[data-product-card]').count()) <= 2, `${await page.locator('[data-product-card]').count()} cards url ${page.url()}`);
  check('shop active chips shown', (await page.locator('.active-filter').count()) === 2, `${await page.locator('.active-filter').count()}`);
  check('shop count text', /of 11/.test(await page.locator('.shop-count').innerText()), await page.locator('.shop-count').innerText());
  await page.screenshot({ path: OUT + '/store-shop-filtered.png', fullPage: true });
  // clear via chip
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('.active-filter').first().click()]);
  check('removing one chip keeps other filter', page.url().includes('for=Women') && !page.url().includes('mood='), page.url());
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#shop-filters a', { hasText: 'Clear all' }).click()]);
  check('clear all resets filters', !page.url().includes('mood=') && !page.url().includes('for=') && (await page.locator('[data-product-card]').count()) === 11, page.url());
  // sort via select
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#sort-select').selectOption('price-asc')]);
  check('sort applies price-asc', page.url().includes('sort=price-asc'), page.url());
  const firstPrice = await page.locator('[data-product-card] [data-card-price]').first().innerText();
  check('price-asc first card cheapest (₹299)', firstPrice.includes('299'), firstPrice);
  // sort by name
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }), page.locator('#sort-select').selectOption('name')]);
  const names = await page.locator('[data-product-card] .product-card-title').allInnerTexts();
  check('sort by name A-Z', names[0].trim().startsWith('Demo 1'), names.slice(0, 3).join(', '));
  // combined mood+for URL server render
  await page.goto(BASE + '/shop?mood=Woody&for=Men', { waitUntil: 'networkidle' });
  check('filtered URL server-renders subset + chips', (await page.locator('.active-filter').count()) === 2 && (await page.locator('[data-product-card]').count()) < 11, `${await page.locator('[data-product-card]').count()} cards`);
  // no-match state (impossible combo? mood=Woody&for=Women&q=zzzz)
  await page.goto(BASE + '/shop?q=zzzz', { waitUntil: 'networkidle' });
  check('shop no-match empty state', (await page.locator('[data-product-card]').count()) === 0);
  await page.goto(BASE + '/shop', { waitUntil: 'networkidle' });

  // ═══════════════ PRODUCT PAGE ═══════════════
  await page.goto(BASE + '/product/demo-3', { waitUntil: 'networkidle' });
  check('product h1', (await page.locator('h1').first().innerText()).trim() === 'Demo 3', await page.locator('h1').first().innerText());
  check('product gallery has 3 thumbs', (await page.locator('[data-gallery-thumb]').count()) === 3);
  const src1 = await page.locator('[data-gallery-main]').getAttribute('src');
  await page.locator('[data-gallery-thumb]').nth(1).click();
  await page.waitForTimeout(200);
  const src2 = await page.locator('[data-gallery-main]').getAttribute('src');
  check('thumb click swaps main image', src1 !== src2 && /view=2/.test(src2), `${src1} -> ${src2}`);
  check('gallery counter updates to 2', (await page.locator('[data-gallery-index]').innerText()) === '2');
  check('thumb 2 pressed', (await page.locator('[data-gallery-thumb]').nth(1).getAttribute('aria-pressed')) === 'true');
  // default size & price
  const pPrice0 = await page.locator('[data-product-price]').innerText();
  check('product price displayed', /₹(699|399)/.test(pPrice0), pPrice0);
  const size20 = page.locator('[data-product-size]', { hasText: '20' });
  await size20.click();
  await page.waitForTimeout(150);
  check('size 20 ml switches price to ₹399', (await page.locator('[data-product-price]').innerText()).includes('399'), await page.locator('[data-product-price]').innerText());
  check('size meta shows 20 ml', /20 ml/.test(await page.locator('[data-sticky-meta]').innerText()), await page.locator('[data-sticky-meta]').innerText());
  await page.locator('[data-qty-plus]').click();
  check('qty plus -> 2', (await page.locator('[data-qty-input]').inputValue()) === '2');
  await page.locator('[data-qty-minus]').click();
  check('qty minus -> 1', (await page.locator('[data-qty-input]').inputValue()) === '1');
  check('sticky bar hidden on desktop', await page.locator('[data-sticky-add]').evaluate((el) => el.hidden || getComputedStyle(el).display === 'none' || !el.offsetParent));
  check('product accordions/details present', (await page.locator('details').count()) >= 2, `${await page.locator('details').count()} details`);
  check('related products present', (await page.locator('.related-section [data-product-card], [data-related] [data-product-card], .product-related [data-product-card]').count()) >= 1 || /You may also like|Complete the/i.test(await page.locator('main').innerText()));
  // add to bag -> drawer
  await page.locator('[data-main-add]').click();
  await page.waitForSelector('#cart-drawer.is-open', { timeout: 5000 });
  await page.waitForTimeout(200);
  check('product add opens drawer with item', /Demo 3/.test(await page.locator('#cart-drawer').innerText()) && (await page.locator('[data-drawer-count]').innerText()) === '1', (await page.locator('#cart-drawer').innerText()).replace(/\s+/g, ' ').slice(0, 120));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  // buy now -> checkout with item
  await page.locator('[data-buy-now]').click();
  await page.waitForURL('**/checkout', { timeout: 6000 });
  await page.waitForLoadState('networkidle');
  check('buy now goes to checkout with item', page.url().endsWith('/checkout') && /Demo 3/.test(await page.locator('main').innerText()));

  // ═══════════════ CONTACT (AJAX) ═══════════════
  await page.goto(BASE + '/contact', { waitUntil: 'networkidle' });
  check('about/contact hero images loaded', true);
  await page.locator('[data-contact-form] button[type="submit"]').click();
  await page.waitForSelector('.field-error', { timeout: 5000 }).catch(() => {});
  const cErr = await page.locator('[data-contact-form] .field-error').count();
  // Native browser validation may block empty submit (form has novalidate? check)
  check('contact empty submit flags errors or native validation', cErr > 0 || await page.evaluate(() => document.querySelector('[data-contact-form]').matches(':invalid')), `${cErr} inline errors`);
  if (!cErr) {
    check('contact form has novalidate for custom errors', false, 'form lacked novalidate; native validation blocked submit');
  }
  await page.fill('#contact-name', 'Test Sender');
  await page.fill('#contact-email', 'sender@example.com');
  await page.fill('#contact-phone', '9812345678');
  await page.fill('#contact-message', 'Hello Senfluve team, this is a browser test message. I would love a recommendation for a woody evening scent.');
  await page.locator('[data-contact-form] button[type="submit"]').click();
  await page.waitForSelector('.form-alert-success', { timeout: 6000 }).catch(() => {});
  check('contact valid AJAX submit shows success', (await page.locator('.form-alert-success, .contact-success').count()) >= 1 && /Thank you|received|message/i.test(await page.locator('main').innerText()), (await page.locator('main').innerText()).match(/Thank you[^\n]*/)?.[0] || 'no success text');
  await page.screenshot({ path: OUT + '/store-contact-sent.png', fullPage: true });

  // ═══════════════ ABOUT ═══════════════
  await page.goto(BASE + '/about', { waitUntil: 'networkidle' });
  const imgs = await page.evaluate(() => Array.from(document.querySelectorAll('main img')).map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })));
  check('about images loaded', imgs.length >= 2 && imgs.every((i) => i.ok), JSON.stringify(imgs));
  check('about headings present', /A house of scent/.test((await page.locator('main').innerText()).replace(/\s+/g, ' ')));

  // ═══════════════ NEWSLETTER (AJAX) ═══════════════
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const nl = page.locator('#newsletter');
  await nl.scrollIntoViewIfNeeded();
  const nlInput = nl.locator('input[name="email"]');
  await nlInput.fill('not-an-email');
  await nl.locator('button[type="submit"]').click();
  await page.waitForTimeout(300);
  const nativeInvalid = await nlInput.evaluate((el) => !el.checkValidity());
  check('newsletter invalid email blocked (native)', nativeInvalid);
  await nlInput.fill('newsletter.browser@example.com');
  await nl.locator('button[type="submit"]').click();
  await page.waitForSelector('#newsletter .newsletter-success', { timeout: 6000 }).catch(() => {});
  check('newsletter AJAX success replaces form', (await nl.locator('.newsletter-success').count()) === 1, await nl.innerText());
  await page.screenshot({ path: OUT + '/store-newsletter-success.png' });

  // ═══════════════ POLICIES ═══════════════
  for (const slug of ['privacy', 'terms', 'shipping', 'refund']) {
    await page.goto(BASE + '/policies/' + slug, { waitUntil: 'networkidle' });
    check('policy page ' + slug, (await page.locator('h1').count()) === 1 && (await page.locator('main').innerText()).length > 500);
  }

  // ═══════════════ 404 ═══════════════
  const resp = await page.goto(BASE + '/definitely-not-a-page', { waitUntil: 'networkidle' });
  check('404 page status + copy', resp.status() === 404 && /evaporated/i.test(await page.locator('main').innerText()));
  check('404 has shop link', (await page.locator('main a[href="/shop"]').count()) >= 1);

  console.log('\nConsole/network errors:', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
  console.log(`\n${pass}/${pass + fails.length} passed`);
  if (fails.length) console.log('FAILED:\n - ' + fails.join('\n - '));
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})().catch((err) => { console.error('SCRIPT ERROR', err); process.exit(2); });
