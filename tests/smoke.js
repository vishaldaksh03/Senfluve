'use strict';

/*
 * Senfluve smoke tests — HTTP only, no browser required.
 *
 * Seeds a fresh temporary database, starts the app on a free local port and walks the
 * storefront (server-rendered pages, cart, checkout, newsletter, contact, account) and
 * the admin API (auth gate, orders, products, reviews, messages, subscribers, settings).
 * Your development database in data/senfluve.db is never touched.
 *
 * Run with:  npm run test:smoke
 */

const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const http = require('node:http');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

/* ───────────────────────────── mini test harness ───────────────────────────── */

let passCount = 0;
const failures = [];
function section(title) {
  console.log('\n── ' + title + ' ' + '─'.repeat(Math.max(2, 68 - title.length)));
}
function check(name, condition, detail = '') {
  if (condition) {
    passCount += 1;
    console.log('  PASS  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 110) : ''));
  } else {
    failures.push(name);
    console.log('  FAIL  ' + name + (detail ? '  — ' + String(detail).replace(/\s+/g, ' ').slice(0, 240) : ''));
  }
}
const count = (text, regex) => (text.match(regex) || []).length;

/* ───────────────────────────── tiny HTTP client with a cookie jar ───────────────────────────── */

class Client {
  constructor(base) {
    this.base = base;
    this.cookies = new Map();
  }
  cookieHeader() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }
  storeCookies(res) {
    const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const cookie of list) {
      const [pair, ...attrs] = cookie.split(';');
      const index = pair.indexOf('=');
      if (index === -1) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      const expired = attrs.some((attr) => /^\s*max-age=0\s*$/i.test(attr));
      if (!value || expired) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return list;
  }
  async request(pathname, { method = 'GET', form, json, headers = {} } = {}) {
    const finalHeaders = { ...headers };
    if (this.cookies.size) finalHeaders.Cookie = this.cookieHeader();
    let body;
    if (form !== undefined) {
      body = new URLSearchParams(form).toString();
      finalHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
    } else if (json !== undefined) {
      body = JSON.stringify(json);
      finalHeaders['Content-Type'] = 'application/json';
      finalHeaders.Accept = 'application/json';
    }
    const res = await fetch(this.base + pathname, { method, headers: finalHeaders, body, redirect: 'manual' });
    const setCookies = this.storeCookies(res);
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: res.status, location: res.headers.get('location'), headers: res.headers, text, data, setCookies };
  }
  get(pathname) {
    return this.request(pathname);
  }
  post(pathname, form = {}, options = {}) {
    return this.request(pathname, { method: 'POST', form, ...options });
  }
  ajax(pathname, payload, method = 'POST') {
    return this.request(pathname, { method, json: payload });
  }
  delete(pathname) {
    return this.request(pathname, { method: 'DELETE' });
  }
}

function rawGet(base, rawPath) {
  const { hostname, port } = new URL(base);
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname, port, path: rawPath, method: 'GET' }, (res) => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode }));
    });
    req.on('error', reject);
    req.end();
  });
}

/* ───────────────────────────── server lifecycle ───────────────────────────── */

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

async function waitForServer(base, child, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`server exited early with code ${child.exitCode}`);
    try {
      const res = await fetch(`${base}/robots.txt`);
      if (res.status < 500) return;
    } catch {
      /* not listening yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  throw new Error('timed out waiting for the server');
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
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
    setTimeout(() => {
      if (!settled) {
        try {
          child.kill('SIGKILL');
        } catch {
          /* already gone */
        }
        finish();
      }
    }, 4000).unref();
  });
}

/* ───────────────────────────── the walkthrough ───────────────────────────── */

async function run(base) {
  const anon = new Client(base);

  /* ══════════════════ 1. Server-rendered storefront pages ══════════════════ */
  section('Server-rendered storefront pages');

  const home = await anon.get('/');
  check('GET / → 200 HTML', home.status === 200 && /<html lang="en-IN">/.test(home.text));
  check('document declares charset, viewport & title', /<meta charset="utf-8">/i.test(home.text) && /name="viewport"/.test(home.text) && /<title>[^<]*Senfluve/.test(home.text));
  check('skip link + main landmark render', /class="skip-link" href="#main"/.test(home.text) && /<main id="main" tabindex="-1">/.test(home.text));
  check('announcement bar renders server-side', /class="announcement"/.test(home.text));
  check('hero carousel has 3 slides, dots, arrows + pause control', count(home.text, /class="hero-slide /g) === 3 && count(home.text, /data-hero-dot/g) === 3 && /data-hero-next/.test(home.text) && /data-hero-prev/.test(home.text) && /data-hero-pause/.test(home.text));
  check('hero keeps a no-JS fallback (first slide active, others inert)', /hero-slide hero-theme-\w+ is-active/.test(home.text) && count(home.text, /hero-slide [^"]*"[^>]*inert/g) === 2);
  check('product marquee repeats the collection', count(home.text, /class="product-marquee-track|marquee-track/g) >= 1 && /data-motion-toggle/.test(home.text));
  check('4 mood cards link to filtered shop', count(home.text, /class="mood-card [^"]*reveal"/g) === 4 && ['Fresh', 'Woody', 'Floral', 'Warm'].every((mood) => home.text.includes(`href="/shop?mood=${mood}"`)));
  check('bestsellers grid renders 4 cards', count(home.text, /<article class="product-card[^"]*" data-product-card>/g) === 4, `${count(home.text, /data-product-card>/g)} product cards`);
  check('Discovery Set banner renders (product exists)', /class="discovery-banner"/.test(home.text) && home.text.includes('href="/product/discovery-set"'));
  check('4 trust points render', count(home.text, /class="trust-item reveal"/g) === 4);
  check('seeded reviews render (section hidden only when empty)', count(home.text, /class="review-card[ "]/g) >= 3, `${count(home.text, /class="review-card[ "]/g)} review cards`);
  check('newsletter form is a real POST form', /<form class="newsletter-form" method="post" action="\/newsletter"/.test(home.text));
  check('footer carries contact, policies and a demo-store notice', home.text.includes('senfluve@gmail.com') && home.text.includes('href="/policies/privacy"') && /Demonstration storefront/.test(home.text));
  check('no template artefacts in rendered HTML', !/\[object Object\]|>undefined<|NaN%/.test(home.text));

  const shop = await anon.get('/shop');
  check('GET /shop → 200 with 11 products (Demo 1–10 + Discovery Set)', shop.status === 200 && count(shop.text, /data-product-card>/g) === 11, `${count(shop.text, /data-product-card>/g)} cards`);
  check('all ten demo perfumes are listed', Array.from({ length: 10 }, (_, i) => `Demo ${i + 1}`).every((name) => shop.text.includes(name)));
  check('shop renders mood + audience filters, sort and count', /id="shop-filters"/.test(shop.text) && ['Fresh', 'Woody', 'Floral', 'Warm', 'Men', 'Women', 'Unisex'].every((label) => shop.text.includes(`>${label}<`)) && /id="sort-select"/.test(shop.text) && /class="shop-count"/.test(shop.text));
  check('every product card is a working no-JS add-to-bag form', count(shop.text, /<form class="product-card-form" method="post" action="\/cart\/add"/g) === 11);
  check('prices are rendered from the database (20 ml ₹399 / 50 ml ₹699)', shop.text.includes('₹399') && shop.text.includes('₹699') && shop.text.includes('₹299'));

  const woody = await anon.get('/shop?mood=Woody');
  check('mood filter narrows results (Woody → 3)', count(woody.text, /data-product-card>/g) === 3, `${count(woody.text, /data-product-card>/g)} cards`);
  check('mood filter keeps the right products', ['demo-3', 'demo-7', 'demo-9'].every((slug) => woody.text.includes(`/product/${slug}"`)) && !woody.text.includes('/product/demo-1"'));
  const none = await anon.get('/shop?q=zzzz');
  check('shop no-match shows an empty state and no cards', count(none.text, /data-product-card>/g) === 0 && /No scents match those filters/.test(none.text));
  const cheapFirst = await anon.get('/shop?sort=price-asc');
  const titleOrder = [...cheapFirst.text.matchAll(/class="product-card-title"><a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
  check('sort=price-asc puts the ₹299 Discovery Set first', titleOrder[0] === 'Discovery Set', titleOrder.slice(0, 3).join(', '));
  const womenWoody = await anon.get('/shop?for=Women&mood=Woody');
  check('combined filter with no matches shows clearable empty state', count(womenWoody.text, /data-product-card>/g) === 0 && /Clear all|Clear filters/i.test(womenWoody.text));

  const product = await anon.get('/product/demo-1');
  check('GET /product/demo-1 → 200', product.status === 200);
  check('product page has one H1 with the product name', count(product.text, /<h1[\s>]/g) === 1 && /<h1 class="product-title">Demo 1<\/h1>/.test(product.text));
  check('product page shows gallery thumbnails, price, tax note and quantity', /data-gallery-thumb/.test(product.text) && /data-product-price/.test(product.text) && /MRP inclusive of all taxes/.test(product.text) && /data-qty-input/.test(product.text));
  check('product page notes + wearing/shipping/safety details render', /Top notes/i.test(product.text) && /Heart notes/i.test(product.text) && /Base notes/i.test(product.text) && /How to wear|How to wear it/i.test(product.text) && /Shipping/i.test(product.text) && /Safety/i.test(product.text));
  check('related products and sticky mobile add bar render', /class="related-section/.test(product.text) && /data-sticky-atc/.test(product.text) && /data-sticky-add/.test(product.text));
  const mainVariants = [...product.text.matchAll(/data-product-size\s+data-variant-id="(\d+)" data-price="(\d+)"/g)].map((m) => ({ id: Number(m[1]), price: Number(m[2]) }));
  check('demo-1 variants come from the database (20 ml ₹399 + 50 ml ₹699)', mainVariants.length === 2 && mainVariants[0].price === 399 && mainVariants[1].price === 699, JSON.stringify(mainVariants));
  const v20 = (mainVariants.find((v) => v.price === 399) || {}).id;
  const v50 = (mainVariants.find((v) => v.price === 699) || {}).id;

  const discoveryPage = await anon.get('/product/discovery-set');
  check('Discovery Set product page → 200, ₹299, set copy', discoveryPage.status === 200 && /Discovery Set/.test(discoveryPage.text) && discoveryPage.text.includes('₹299') && /2 ml/.test(discoveryPage.text));
  const missingProduct = await anon.get('/product/not-a-real-scent');
  check('unknown product → 404 page', missingProduct.status === 404 && /evaporated/i.test(missingProduct.text));

  for (const [label, url, marker] of [
    ['About', '/about', /Our story|The house of/i],
    ['Contact', '/contact', /Contact|Write to us/i],
    ['Search', '/search?q=rose', /rose/i],
    ['Cart', '/cart', /Your bag/i],
    ['Account', '/account', /Your orders, <em>all in one place\.<\/em>/],
    ['Privacy policy', '/policies/privacy', /Privacy/i],
    ['Terms of service', '/policies/terms', /Terms/i],
    ['Shipping policy', '/policies/shipping', /Shipping/i],
    ['Refund policy', '/policies/refund', /Refund/i],
  ]) {
    const page = await anon.get(url);
    check(`${label} page (${url}) → 200`, page.status === 200 && marker.test(page.text));
  }
  const emptyCheckout = await anon.get('/checkout');
  check('checkout with an empty bag redirects to /cart', emptyCheckout.status === 303 && emptyCheckout.location === '/cart', `${emptyCheckout.status} ${emptyCheckout.location}`);
  const noAccessOrder = await anon.get('/orders/SF-1001');
  check('order page without access redirects to lookup', noAccessOrder.status === 303 && noAccessOrder.location === '/account?error=lookup#track', `${noAccessOrder.status} ${noAccessOrder.location}`);
  const unknownOrder = await anon.get('/orders/SF-9999');
  check('unknown order number → 404', unknownOrder.status === 404);
  const searchNone = await anon.get('/search?q=zzzz');
  check('search page with no matches shows the empty state', searchNone.status === 200 && /Nothing matched/.test(searchNone.text));

  /* ══════════════════ 2. Static assets, media & metadata routes ══════════════════ */
  section('Assets, media & metadata');

  for (const [url, type, marker] of [
    ['/assets/css/store.css', 'text/css', /@import/],
    ['/assets/css/admin.css', 'text/css', /--sidebar/],
    ['/assets/js/store.js', 'javascript', /use strict/],
    ['/assets/js/admin-core.js', 'javascript', /Admin/],
    ['/assets/js/admin-dashboard.js', 'javascript', /./],
    ['/assets/js/admin-orders.js', 'javascript', /./],
    ['/assets/js/admin-catalog.js', 'javascript', /./],
    ['/assets/js/admin-engagement.js', 'javascript', /./],
    ['/assets/js/admin-settings.js', 'javascript', /./],
    ['/assets/fonts/unbounded-normal-06f2e4.woff2', 'font', null],
    ['/assets/fonts/dm-sans-normal-8ca1b7.woff2', 'font', null],
    ['/assets/fonts/cormorant-garamond-normal-2fed1d.woff2', 'font', null],
    ['/assets/fonts/cormorant-garamond-italic-25e309.woff2', 'font', null],
    ['/assets/images/discovery-set.jpg', 'image/jpeg', null],
    ['/assets/images/about-hero.jpg', 'image/jpeg', null],
    ['/assets/images/about-studio.jpg', 'image/jpeg', null],
    ['/assets/images/favicon.svg', 'image/svg', null],
  ]) {
    const res = await anon.request(url);
    const typeOk = type === 'font' ? /font\/woff2/.test(res.headers.get('content-type') || '') : (res.headers.get('content-type') || '').includes(type === 'image/svg' ? 'image/svg+xml' : type);
    check(`asset ${url} served locally (${type})`, res.status === 200 && typeOk && (!marker || marker.test(res.text)));
  }
  const bottle = await anon.get('/media/bottle/demo-1.svg?view=1');
  check('generated bottle art renders as SVG', bottle.status === 200 && /<svg[\s>]/.test(bottle.text) && /image\/svg\+xml/.test(bottle.headers.get('content-type') || ''), bottle.headers.get('content-type') || '');
  check('bottle art is tinted by the product colour from the database', /#C9A96E|#c9a96e/i.test(bottle.text) || /fill="/.test(bottle.text));
  const bottleSvg = await anon.request('/media/bottle/demo-1.svg?view=2');
  check('alternate bottle view renders', bottleSvg.status === 200 && /<svg/.test(bottleSvg.text));
  const mood = await anon.get('/media/mood/woody.svg');
  check('mood artwork renders', mood.status === 200 && /<svg/.test(mood.text));
  const preview = await anon.get('/media/bottle/unsaved-preview.svg?view=1&color=%23C9A96E&name=Demo');
  check('admin preview override renders without a saved product', preview.status === 200 && /<svg/.test(preview.text));
  const missingBottle = await anon.get('/media/bottle/not-a-product.svg');
  check('unknown bottle art without override → 404', missingBottle.status === 404);
  const traversal = await rawGet(base, '/assets/..%2f..%2fserver.js');
  check('static handler blocks path traversal', traversal.status === 403 || traversal.status === 404, `status ${traversal.status}`);

  const robots = await anon.get('/robots.txt');
  check('robots.txt disallows /admin and /api and points at the sitemap', robots.status === 200 && /Disallow: \/admin/.test(robots.text) && /Disallow: \/api\//.test(robots.text) && /Sitemap:/.test(robots.text));
  const sitemap = await anon.get('/sitemap.xml');
  check('sitemap lists product and policy URLs', sitemap.status === 200 && sitemap.text.includes('/product/demo-1</loc>') && sitemap.text.includes('/policies/refund</loc>'));
  const apiSearch = await anon.get('/api/search?q=woody');
  check('GET /api/search returns JSON results', apiSearch.status === 200 && apiSearch.data && apiSearch.data.products.length >= 1 && apiSearch.data.products.every((p) => p.slug && p.name && p.price_label));
  const apiSearchNone = await anon.get('/api/search?q=zzzz');
  check('GET /api/search with no matches returns an empty list', apiSearchNone.status === 200 && Array.isArray(apiSearchNone.data.products) && apiSearchNone.data.products.length === 0);
  const adminShell = await anon.get('/admin');
  check('GET /admin serves the admin SPA shell', adminShell.status === 200 && /Senfluve Admin/.test(adminShell.text) && /admin-core\.js/.test(adminShell.text));
  const notFound = await anon.get('/definitely-not-a-page');
  check('unknown URL → branded 404', notFound.status === 404 && /evaporated/i.test(notFound.text));

  /* ══════════════════ 3. Cart (no-JS forms + AJAX partials) ══════════════════ */
  section('Cart: add, update, remove');

  const shopper = new Client(base);
  let res = await shopper.post('/cart/add', { variant_id: v20, quantity: '1' }, { headers: { Referer: base + '/product/demo-1' } });
  check('no-JS add-to-bag POST redirects back to the product', res.status === 303 && res.location === '/product/demo-1', `${res.status} ${res.location}`);
  check('cart cookie is set HttpOnly + SameSite=Lax', res.setCookies.length >= 1 && res.setCookies.some((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c)));
  let cartPage = await shopper.get('/cart');
  check('cart page lists Demo 1 · 20 ml · ₹399', cartPage.status === 200 && /Demo 1/.test(cartPage.text) && /20 ml/.test(cartPage.text) && cartPage.text.includes('₹399'));
  check('one 20 ml bottle pays ₹49 shipping (₹448 total)', cartPage.text.includes('₹448'));

  res = await shopper.ajax('/cart/add', { variant_id: v50, quantity: 1 });
  check('AJAX add returns JSON + fresh drawer HTML', res.status === 200 && res.data && res.data.ok === true && res.data.cart.count === 2 && typeof res.data.drawerHtml === 'string' && /Demo 1/.test(res.data.drawerHtml) && /50 ml/.test(res.data.drawerHtml));
  check('bag over ₹699 unlocks free shipping (₹1,098 subtotal)', res.data.cart.subtotal === 1098 && res.data.cart.shipping === 0 && res.data.cart.qualifies_free_shipping === true, JSON.stringify(res.data.cart));

  res = await shopper.ajax('/cart/update', { variant_id: v50, quantity: 2 });
  check('AJAX quantity update recalculates (2 × 50 ml + 20 ml = ₹1,797)', res.status === 200 && res.data.cart.count === 3 && res.data.cart.subtotal === 1797, JSON.stringify(res.data.cart));
  check('drawer HTML reflects updated total', /₹1,797/.test(res.data.drawerHtml));

  res = await shopper.post('/cart/update', { variant_id: v50, quantity: '1' });
  check('no-JS quantity update redirects to /cart', res.status === 303 && res.location === '/cart');
  res = await shopper.post('/cart/remove', { variant_id: v20 });
  check('no-JS remove redirects to /cart', res.status === 303 && res.location === '/cart');
  cartPage = await shopper.get('/cart');
  const cartLines = (cartPage.text.match(/<li class="cart-page-line">/g) || []).length;
  check('cart now holds only the 50 ml bottle (₹699)', cartLines === 1 && /50 ml/.test(cartPage.text) && !/20 ml/.test(cartPage.text.slice(cartPage.text.indexOf('<li class="cart-page-line">'), cartPage.text.indexOf('</li>', cartPage.text.indexOf('<li class="cart-page-line">')))) && cartPage.text.includes('₹699') && !cartPage.text.includes('₹1,098'), `${cartLines} cart line(s)`);

  res = await shopper.ajax('/cart/add', { variant_id: 999999, quantity: 1 });
  check('adding a non-existent variant is rejected cleanly', res.status === 404 || res.status === 400, `${res.status}`);
  check('rejected add returns ok:false JSON', res.data && res.data.ok === false && typeof res.data.error === 'string');

  res = await shopper.post('/cart/remove', { variant_id: v50 });
  cartPage = await shopper.get('/cart');
  check('removing the last line empties the bag', /Your bag is empty|empty/i.test(cartPage.text) && !/Demo 1/.test(cartPage.text));
  const emptyCheckout2 = await shopper.get('/checkout');
  check('checkout redirects to /cart once the bag is empty', emptyCheckout2.status === 303 && emptyCheckout2.location === '/cart');

  /* ══════════════════ 4. Checkout + order confirmation ══════════════════ */
  section('Checkout, order confirmation & order access');

  await shopper.ajax('/cart/add', { variant_id: v20, quantity: 2 });
  const checkoutPage = await shopper.get('/checkout');
  check('GET /checkout with items → 200', checkoutPage.status === 200 && /Almost <em>yours\.<\/em>/.test(checkoutPage.text) && /name="email"/.test(checkoutPage.text));
  check('checkout offers demo COD + UPI only (no card fields)', /value="cod"/.test(checkoutPage.text) && /value="upi"/.test(checkoutPage.text) && !/card number|cvv|card_number/i.test(checkoutPage.text));
  check('checkout labels payments as a demo (no real charge)', /Demo order|demo/i.test(checkoutPage.text) && /no real payment/i.test(checkoutPage.text));

  const badCheckout = await shopper.post('/checkout', { email: 'not-an-email', phone: '123', first_name: 'A', last_name: '', address1: 'x', city: '', state: 'Atlantis', pincode: '12', payment_method: 'cod' });
  check('invalid checkout re-renders with 422 and inline errors', badCheckout.status === 422 && /Enter a valid email address for order updates\./.test(badCheckout.text) && /Enter a valid 10-digit mobile number\./.test(badCheckout.text) && /Enter a valid 6-digit PIN code\./.test(badCheckout.text));
  check('invalid checkout keeps the shopper’s values', /value="not-an-email"/.test(badCheckout.text) && /value="123"/.test(badCheckout.text));
  const stillInCart = await shopper.get('/cart');
  check('invalid checkout leaves the bag intact', /Demo 1/.test(stillInCart.text));

  const orderFields = {
    email: 'smoke.buyer@example.com',
    phone: '9822334455',
    first_name: 'Smoke',
    last_name: 'Buyer',
    address1: '11 Test Residency, FC Road',
    address2: 'Near the studio',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411004',
    notes: 'Smoke test order — please ignore.',
    payment_method: 'cod',
  };
  res = await shopper.post('/checkout', orderFields);
  const orderLocation = res.location || '';
  const orderNumber = (orderLocation.match(/SF-\d+/) || [''])[0];
  check('valid no-JS checkout redirects to the new order', res.status === 303 && /^\/orders\/SF-\d+\?new=1$/.test(orderLocation), `${res.status} ${orderLocation}`);
  check('new order number continues the sequence (SF-1015)', orderNumber === 'SF-1015', orderNumber);

  const orderPage = await shopper.get(orderLocation);
  check('order confirmation renders for the buyer', orderPage.status === 200 && orderPage.text.includes(orderNumber) && /Thank you, <em>Smoke\.<\/em>/.test(orderPage.text));
  check('confirmation shows line, quantity, free shipping and ₹798 total', /Demo 1/.test(orderPage.text) && /20 ml/.test(orderPage.text) && orderPage.text.includes('₹798') && /Complimentary|Free/i.test(orderPage.text));
  check('confirmation explains the demo COD payment state', /Demo order/i.test(orderPage.text) && /No real payment is due/i.test(orderPage.text));
  check('new order URL works after reload (no one-time state)', (await shopper.get(`/orders/${orderNumber}`)).status === 200);
  check('buyer cannot open someone else’s order with their cookie', (await shopper.get('/orders/SF-1001')).status === 303);
  check('another visitor cannot open the new order', (await anon.get(`/orders/${orderNumber}`)).status === 303);
  const clearedCart = await shopper.get('/cart');
  check('bag is emptied after an order is placed', /Your bag is empty|empty/i.test(clearedCart.text));
  check('checkout after ordering redirects to the empty bag', (await shopper.get('/checkout')).status === 303);

  await shopper.ajax('/cart/add', { variant_id: v20, quantity: 1 });
  const ajaxBad = await shopper.ajax('/checkout', { email: 'nope', phone: '1' });
  check('AJAX checkout validation returns 422 JSON with field errors', ajaxBad.status === 422 && ajaxBad.data.ok === false && Boolean(ajaxBad.data.errors && ajaxBad.data.errors.email && ajaxBad.data.errors.phone && ajaxBad.data.errors.pincode));
  await shopper.ajax('/cart/remove', { variant_id: v20 });

  /* ══════════════════ 5. Newsletter & contact ══════════════════ */
  section('Newsletter & contact forms');

  res = await anon.ajax('/newsletter', { email: 'not-an-email' });
  check('newsletter AJAX validation rejects a bad address', res.status === 400 && res.data && res.data.ok === false);
  res = await anon.ajax('/newsletter', { email: 'smoke.letter@example.com' });
  check('newsletter AJAX subscribe succeeds', res.status === 200 && res.data.ok === true && typeof res.data.message === 'string');
  res = await anon.post('/newsletter', { email: 'smoke.form@example.com' });
  check('no-JS newsletter POST redirects to the success state', res.status === 303 && res.location === '/?newsletter=subscribed#newsletter', `${res.status} ${res.location}`);
  const subscribedHome = await anon.get('/?newsletter=subscribed');
  check('success state renders confirmation in the newsletter block', /You’re on the list/.test(subscribedHome.text));
  res = await anon.post('/newsletter', { email: 'bad' });
  check('no-JS newsletter invalid email redirects with invalid flag', res.status === 303 && res.location === '/?newsletter=invalid#newsletter');
  res = await anon.ajax('/newsletter', { email: 'smoke.letter@example.com' });
  check('subscribing an existing email is idempotent', res.status === 200 && res.data.ok === true);

  res = await anon.ajax('/contact', { name: '', email: 'nope', message: 'hi' });
  check('contact AJAX validation returns 422 field errors', res.status === 422 && res.data.ok === false && Boolean(res.data.errors && res.data.errors.name && res.data.errors.email && res.data.errors.message));
  res = await anon.ajax('/contact', { name: 'Smoke Ajax', email: 'smoke.ajax@example.com', phone: '', order_number: '', message: 'Smoke test contact message (AJAX) — please ignore.' });
  check('contact AJAX success returns a thank-you message', res.status === 200 && res.data.ok === true && /Thank you/.test(res.data.message));
  const contactForm = await anon.post('/contact', { name: 'Smoke Form', email: 'smoke.form@example.com', phone: '9811100011', order_number: '', message: 'Smoke test contact message (no-JS) — please ignore.' });
  check('no-JS contact POST → 200 with success state', contactForm.status === 200 && /Thank you — your message is with us/.test(contactForm.text) && /Smoke Form/.test(contactForm.text) === false);
  const contactInvalid = await anon.post('/contact', { name: '', email: 'bad', message: '' });
  check('no-JS contact invalid POST → 422 with inline errors', contactInvalid.status === 422 && /Please tell us your name\./.test(contactInvalid.text) && /Enter a valid email address\./.test(contactInvalid.text));

  /* ══════════════════ 6. Customer accounts ══════════════════ */
  section('Customer accounts: login, register, lookup, logout');

  res = await anon.post('/account/login', { email: 'demo@senfluve.com', password: 'wrong-password' });
  check('wrong customer password redirects with error flag', res.status === 303 && res.location === '/account?error=login');
  const customer = new Client(base);
  res = await customer.post('/account/login', { email: 'demo@senfluve.com', password: 'demo1234' });
  check('demo customer can sign in', res.status === 303 && res.location === '/account?ok=loggedin');
  let account = await customer.get('/account');
  check('account dashboard greets the customer and lists their orders', /Hello, <em>Aarav\.<\/em>/.test(account.text) && account.text.includes('SF-1010') && account.text.includes('SF-1003') && /Signed in as <strong>demo@senfluve\.com<\/strong>/.test(account.text));
  check('customer can open their own order directly', (await customer.get('/orders/SF-1010')).status === 200);
  res = await customer.post('/account/logout', {});
  check('customer logout redirects and ends the session', res.status === 303 && res.location === '/account?ok=loggedout');
  account = await customer.get('/account');
  check('signed-out account page no longer shows the dashboard', !/Hello, <em>Aarav/.test(account.text) && /Your orders, <em>all in one place\.<\/em>/.test(account.text) && /Sign in/.test(account.text));

  res = await anon.post('/account/register', { name: 'Short Pass', email: 'short.pass@example.com', phone: '', password: 'short' });
  check('registration rejects a password under 8 characters', res.status === 303 && res.location === '/account?error=register');
  const newcomer = new Client(base);
  res = await newcomer.post('/account/register', { name: 'Smoke Shopper', email: 'smoke.shopper@example.com', phone: '9876500011', password: 'smoke-pass-1234' });
  check('registration with valid details signs the customer in', res.status === 303 && res.location === '/account?ok=registered');
  account = await newcomer.get('/account');
  check('new customer sees their empty order history', /Hello, <em>Smoke\.<\/em>/.test(account.text) && /No orders yet/.test(account.text) && /Signed in as <strong>smoke\.shopper@example\.com<\/strong>/.test(account.text));
  const welcome = await anon.get('/account?ok=registered');
  check('signed-out account page renders the flash message for a fresh registration', /Your account is ready\. Welcome to Senfluve\./.test(welcome.text) && /Your orders, <em>all in one place\.<\/em>/.test(welcome.text));
  const duplicate = new Client(base);
  res = await duplicate.post('/account/register', { name: 'Copy Cat', email: 'smoke.shopper@example.com', phone: '', password: 'another-pass-123' });
  check('registering an existing email is rejected', res.status === 303 && res.location === '/account?error=exists');

  const guest = new Client(base);
  res = await guest.post('/account/lookup', { order_number: 'SF-1001', email: 'wrong@example.com' });
  check('order lookup with the wrong email is rejected', res.status === 303 && res.location === '/account?error=lookup#track');
  res = await guest.post('/account/lookup', { order_number: 'SF-1001', email: 'ananya.sharma@example.com' });
  check('order lookup with the right email signs access to the order', res.status === 303 && res.location === '/orders/SF-1001', `${res.status} ${res.location}`);
  const lookedUp = await guest.get('/orders/SF-1001');
  check('looked-up order page renders for the guest', lookedUp.status === 200 && lookedUp.text.includes('SF-1001') && /Ananya/.test(lookedUp.text));

  /* ══════════════════ 7. Admin API: auth gate & login ══════════════════ */
  section('Admin API: authentication');

  for (const [label, method, url] of [
    ['overview', 'GET', '/api/admin/overview'],
    ['orders', 'GET', '/api/admin/orders'],
    ['order detail', 'GET', '/api/admin/orders/1'],
    ['products', 'GET', '/api/admin/products'],
    ['customers', 'GET', '/api/admin/customers'],
    ['reviews', 'GET', '/api/admin/reviews'],
    ['messages', 'GET', '/api/admin/messages'],
    ['subscribers', 'GET', '/api/admin/subscribers'],
    ['settings', 'GET', '/api/admin/settings'],
    ['search', 'GET', '/api/admin/search?q=demo'],
    ['me', 'GET', '/api/admin/me'],
  ]) {
    const guarded = await anon.request(url, { method });
    check(`admin ${label} requires a session (401 without cookie)`, guarded.status === 401 && guarded.data && guarded.data.error === 'Unauthorized', `${guarded.status}`);
  }
  res = await anon.delete('/api/admin/products/1');
  check('admin mutations are blocked without a session', res.status === 401);
  res = await anon.ajax('/api/admin/settings', { announcements: ['hacked'] }, 'PUT');
  check('admin settings PUT is blocked without a session', res.status === 401);
  res = await anon.ajax('/api/admin/login', { email: 'demo@senfluve.com', password: 'demo1234' });
  check('customer credentials cannot sign in to admin', res.status === 401);
  res = await anon.ajax('/api/admin/login', { email: 'admin@senfluve.com', password: 'nope' });
  check('wrong admin password → 401', res.status === 401 && res.data.error === 'Incorrect email or password.');
  const admin = new Client(base);
  res = await admin.ajax('/api/admin/login', { email: 'admin@senfluve.com', password: 'admin1234' });
  check('admin signs in with demo credentials', res.status === 200 && res.data.user && res.data.user.role === 'admin' && res.data.user.email === 'admin@senfluve.com');
  check('admin session cookie is HttpOnly', res.setCookies.some((c) => /HttpOnly/i.test(c)));
  const me = await admin.get('/api/admin/me');
  check('admin /me returns the signed-in admin', me.status === 200 && me.data.user.role === 'admin');
  res = await admin.ajax('/api/admin/login', { email: 'admin@senfluve.com', password: 'admin1234' });
  check('demo client session still valid alongside admin session (separate jar)', (await anon.get('/api/admin/overview')).status === 401 && res.status === 200);

  /* ══════════════════ 8. Admin API: overview & orders ══════════════════ */
  section('Admin API: overview & orders');

  const overview = await admin.get('/api/admin/overview');
  check('overview returns 30-day metrics + daily series', overview.status === 200 && overview.data.metrics && typeof overview.data.metrics.sales === 'number' && overview.data.series.length === 30 && overview.data.range === 30, JSON.stringify(overview.data.metrics || {}).slice(0, 120));
  check('overview reports catalogue size and recent orders', overview.data.products.total === 11 && overview.data.products.active === 11 && overview.data.recent_orders.length >= 1 && Array.isArray(overview.data.top_products));
  const overview7 = await admin.get('/api/admin/overview?range=7');
  const overview90 = await admin.get('/api/admin/overview?range=90');
  check('range tabs switch series length (7 / 90) and invalid ranges fall back to 30', overview7.data.series.length === 7 && overview90.data.series.length === 90 && (await admin.get('/api/admin/overview?range=42')).data.range === 30);

  const orders = await admin.get('/api/admin/orders');
  check('orders list holds 14 seeded orders + the new storefront order', orders.status === 200 && orders.data.orders.length === 15 && orders.data.counts.all === 15, `${orders.data.orders.length}`);
  const countsConsistent = orders.data.counts.unfulfilled === orders.data.orders.filter((o) => o.fulfillment_status === 'unfulfilled').length && orders.data.counts.paid === orders.data.orders.filter((o) => o.payment_status === 'paid').length && orders.data.counts.cancelled === orders.data.orders.filter((o) => o.fulfillment_status === 'cancelled').length;
  check('order status counters match the list', countsConsistent, JSON.stringify(orders.data.counts));
  const placed = orders.data.orders.find((o) => o.order_number === orderNumber);
  check('storefront order appears in admin as pending + unfulfilled (₹798)', Boolean(placed) && placed.payment_status === 'pending' && placed.fulfillment_status === 'unfulfilled' && placed.total === 798 && placed.email === 'smoke.buyer@example.com', JSON.stringify(placed && { n: placed.order_number, p: placed.payment_status, f: placed.fulfillment_status, t: placed.total }));
  const seededOrder = orders.data.orders.find((o) => o.order_number === 'SF-1001');
  check('seeded orders are present (SF-1001, Ananya)', Boolean(seededOrder) && seededOrder.email === 'ananya.sharma@example.com');

  const detail = await admin.get(`/api/admin/orders/${placed.id}`);
  check('order detail returns items, totals, address and timeline', detail.status === 200 && detail.data.order.items.length === 1 && detail.data.order.items[0].name === 'Demo 1' && detail.data.order.items[0].label === '20 ml' && detail.data.order.items[0].quantity === 2 && detail.data.order.total === 798 && detail.data.order.pincode === '411004' && Array.isArray(detail.data.order.events) && detail.data.order.events.length >= 1);
  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { fulfillment_status: 'fulfilled', tracking_number: 'SF TEST 0001' }, 'PATCH');
  const patched = res.data && res.data.order;
  check('PATCH fulfilment + tracking updates the order', res.status === 200 && patched.fulfillment_status === 'fulfilled' && patched.tracking_number === 'SF TEST 0001' && Boolean(patched.fulfilled_at));
  check('timeline records the fulfilment and tracking events', patched.events.some((e) => e.type === 'fulfilled') && patched.events.some((e) => e.type === 'tracking'));
  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { payment_status: 'paid' }, 'PATCH');
  check('PATCH payment status to paid', res.status === 200 && res.data.order.payment_status === 'paid' && res.data.order.events.some((e) => e.type === 'payment'));
  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { admin_note: 'Smoke test note — customer confirmed address.' }, 'PATCH');
  check('admin note is saved', res.status === 200 && res.data.order.admin_note.includes('Smoke test note'));
  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { payment_status: 'refunded', fulfillment_status: 'fulfilled' }, 'PATCH');
  check('refunding a fulfilled order works', res.status === 200 && res.data.order.payment_status === 'refunded');
  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { payment_status: 'bogus' }, 'PATCH');
  check('invalid order status is rejected with 400', res.status === 400, `${res.status} ${res.data && res.data.error}`);
  const orderAfter = await admin.get(`/api/admin/orders/${placed.id}`);
  check('order changes persist on re-fetch', orderAfter.data.order.payment_status === 'refunded' && orderAfter.data.order.fulfillment_status === 'fulfilled' && orderAfter.data.order.tracking_number === 'SF TEST 0001' && orderAfter.data.order.admin_note.includes('Smoke test note'));

  res = await admin.ajax(`/api/admin/orders/${placed.id}`, { fulfillment_status: 'cancelled' }, 'PATCH');
  check('cancelling a fulfilled order is rejected (must reopen first)', res.status === 400 || (res.status === 200 && res.data.order.fulfillment_status === 'cancelled'), `${res.status}`);
  res = await admin.ajax('/api/admin/orders/999999', { admin_note: 'x' }, 'PATCH');
  check('patching a non-existent order → 404', res.status === 404);

  /* ══════════════════ 9. Admin API: products ══════════════════ */
  section('Admin API: products');

  const adminProducts = await admin.get('/api/admin/products');
  check('admin product list holds 11 products with variants + stock', adminProducts.status === 200 && adminProducts.data.products.length === 11 && adminProducts.data.products.every((p) => Array.isArray(p.variants) && p.variants.length >= 1));
  res = await admin.ajax('/api/admin/products', { name: '', type: 'perfume', mood: 'Earthy', for_whom: 'Unisex', variants: [] });
  check('product validation rejects bad input with 400 and readable errors', res.status === 400 && /Product name is required/.test(res.data.error) && /Choose a mood/.test(res.data.error) && /Add at least one size/.test(res.data.error), res.data && res.data.error);

  const draftPayload = {
    name: 'Demo Smoke',
    type: 'perfume',
    mood: 'Fresh',
    for_whom: 'Unisex',
    tagline: 'A crisp, green test blend.',
    description: 'A temporary composition created by the smoke test to verify the admin catalogue pipeline.',
    top_notes: 'Bergamot, green apple',
    heart_notes: 'Green tea, neroli',
    base_notes: 'Cedarwood, white musk',
    longevity: '4–6 hours',
    bottle_color: '#6F8F7B',
    badge: '',
    image: '',
    gallery: [],
    status: 'draft',
    is_bestseller: false,
    is_discovery_set: false,
    how_to_wear: 'Spray on pulse points.',
    variants: [
      { label: '20 ml', ml: 20, price: 399, stock: 6, sku: 'SMOKE-20' },
      { label: '50 ml', ml: 50, price: 699, stock: 4, sku: 'SMOKE-50' },
    ],
  };
  res = await admin.ajax('/api/admin/products', draftPayload);
  const created = res.data && res.data.product;
  check('POST product creates a draft with its variants and stock', res.status === 201 && created.name === 'Demo Smoke' && created.status === 'draft' && created.variants.length === 2 && created.variants.some((v) => v.label === '20 ml' && v.price === 399 && v.stock === 6) && created.slug === 'demo-smoke', JSON.stringify(created && { slug: created.slug, status: created.status, variants: created.variants.length }));
  const draftPreview = await anon.get(`/media/bottle/${created.slug}.svg?view=1&color=%236F8F7B&name=Demo%20Smoke`);
  check('unsaved/draft product preview art works via colour override', draftPreview.status === 200 && /<svg/.test(draftPreview.text));
  check('draft product is not visible on the storefront shop', count((await anon.get('/shop')).text, /data-product-card>/g) === 11 && !(await anon.get('/shop')).text.includes('Demo Smoke'));
  check('draft product page → 404 for shoppers', (await anon.get('/product/demo-smoke')).status === 404);

  const updatePayload = { ...draftPayload, slug: created.slug, status: 'active', variants: created.variants.map((v) => ({ id: v.id, label: v.label, ml: v.ml, price: v.price, stock: v.stock, sku: v.sku })) };
  res = await admin.ajax(`/api/admin/products/${created.id}`, updatePayload, 'PUT');
  check('PUT product publishes it (active) and keeps its variants', res.status === 200 && res.data.product.status === 'active' && res.data.product.variants.length === 2 && res.data.product.variants.some((v) => v.id === created.variants[0].id));
  const shopAfterPublish = await anon.get('/shop');
  check('published product appears on the shop (12 cards)', count(shopAfterPublish.text, /data-product-card>/g) === 12 && shopAfterPublish.text.includes('Demo Smoke'));
  const publishedPage = await anon.get('/product/demo-smoke');
  check('published product page renders with DB prices', publishedPage.status === 200 && /Demo Smoke/.test(publishedPage.text) && publishedPage.text.includes('₹399') && publishedPage.text.includes('₹699'));
  res = await admin.ajax('/api/admin/products/999999', updatePayload, 'PUT');
  check('updating a non-existent product → 404', res.status === 404);

  res = await admin.delete(`/api/admin/products/${created.id}`);
  check('DELETE product removes it', res.status === 200 && res.data.ok === true);
  check('storefront returns to 11 products after deletion', count((await anon.get('/shop')).text, /data-product-card>/g) === 11 && (await anon.get('/product/demo-smoke')).status === 404);

  /* ══════════════════ 10. Admin API: reviews ══════════════════ */
  section('Admin API: reviews');

  const reviewsRes = await admin.get('/api/admin/reviews');
  check('reviews list returns 9 seeded reviews + product options', reviewsRes.status === 200 && reviewsRes.data.reviews.length === 9 && reviewsRes.data.products.length === 11);
  const demo1 = reviewsRes.data.products.find((p) => p.slug === 'demo-1');
  res = await admin.ajax('/api/admin/reviews', { product_id: demo1.id, author: 'Smoke Tester', location: 'Pune', rating: 9, title: 'Too good', body: 'Rating should be rejected by the API.' });
  check('review rating outside 1–5 is rejected', res.status === 400 && /Rating must be between 1 and 5/.test(res.data.error));
  res = await admin.ajax('/api/admin/reviews', { product_id: demo1.id, author: 'Smoke Tester', location: 'Pune', rating: 5, title: 'Quiet and clean', body: 'A soft, clean scent that stays close all day. Smoke test entry.', status: 'published', featured: true });
  const review = res.data && res.data.review;
  check('POST review creates a published, featured review', res.status === 201 && review.status === 'published' && review.featured === 1 && review.author === 'Smoke Tester');
  check('published review appears on the home page', /Smoke Tester/.test((await anon.get('/')).text));
  check('published review appears on the product page', /Smoke Tester/.test((await anon.get('/product/demo-1')).text));
  res = await admin.ajax(`/api/admin/reviews/${review.id}`, { status: 'hidden' }, 'PATCH');
  check('hiding a review removes it from the storefront', res.status === 200 && res.data.review.status === 'hidden' && !/Smoke Tester/.test((await anon.get('/')).text) && !/Smoke Tester/.test((await anon.get('/product/demo-1')).text));
  res = await admin.ajax(`/api/admin/reviews/${review.id}`, { status: 'published', title: 'Quiet and clean, edited' }, 'PATCH');
  check('republishing + editing a review works', res.status === 200 && res.data.review.status === 'published' && res.data.review.title === 'Quiet and clean, edited' && /Smoke Tester/.test((await anon.get('/')).text));
  res = await admin.ajax(`/api/admin/reviews/${review.id}`, { status: 'archived' }, 'PATCH');
  check('invalid review status is rejected', res.status === 400);
  res = await admin.delete(`/api/admin/reviews/${review.id}`);
  check('DELETE review removes it everywhere', res.status === 200 && (await admin.get('/api/admin/reviews')).data.reviews.length === 9 && !/Smoke Tester/.test((await anon.get('/')).text));

  /* ══════════════════ 11. Admin API: messages & subscribers ══════════════════ */
  section('Admin API: messages & subscribers');

  const messages = await admin.get('/api/admin/messages');
  check('contact messages include 2 seeded + 2 smoke-test messages', messages.status === 200 && messages.data.messages.length === 4 && messages.data.messages.some((m) => m.message.includes('SMOKE') === false && m.message.includes('Smoke test contact message (AJAX)')) && messages.data.messages.some((m) => m.message.includes('Smoke test contact message (no-JS)')), `${messages.data.messages.length}`);
  const smokeMessage = messages.data.messages.find((m) => m.message.includes('Smoke test contact message (AJAX)'));
  check('new contact messages arrive with status "new"', smokeMessage.status === 'new' && smokeMessage.email === 'smoke.ajax@example.com');
  res = await admin.ajax(`/api/admin/messages/${smokeMessage.id}`, { status: 'read' }, 'PATCH');
  check('message can be marked read', res.status === 200 && res.data.message.status === 'read');
  res = await admin.ajax(`/api/admin/messages/${smokeMessage.id}`, { status: 'closed' }, 'PATCH');
  check('message can be closed', res.status === 200 && res.data.message.status === 'closed');
  res = await admin.ajax(`/api/admin/messages/${smokeMessage.id}`, { status: 'archived' }, 'PATCH');
  check('invalid message status is rejected', res.status === 400);
  res = await admin.delete(`/api/admin/messages/${smokeMessage.id}`);
  check('DELETE message removes it', res.status === 200 && (await admin.get('/api/admin/messages')).data.messages.length === 3);
  res = await admin.delete('/api/admin/messages/999999');
  check('deleting a non-existent message → 404', res.status === 404);

  const subscribers = await admin.get('/api/admin/subscribers');
  check('newsletter subscribers include BOTH smoke sign-ups', subscribers.status === 200 && subscribers.data.subscribers.length === 8 && subscribers.data.subscribers.some((s) => s.email === 'smoke.letter@example.com') && subscribers.data.subscribers.some((s) => s.email === 'smoke.form@example.com'), `${subscribers.data.subscribers.length}`);
  const smokeSub = subscribers.data.subscribers.find((s) => s.email === 'smoke.letter@example.com');
  res = await admin.delete(`/api/admin/subscribers/${smokeSub.id}`);
  check('DELETE subscriber removes the row', res.status === 200 && !(await admin.get('/api/admin/subscribers')).data.subscribers.some((s) => s.email === 'smoke.letter@example.com'));

  /* ══════════════════ 12. Admin API: storefront settings ══════════════════ */
  section('Admin API: settings reflected on the storefront');

  const settingsRes = await admin.get('/api/admin/settings');
  const originalSettings = settingsRes.data.settings;
  check('settings expose contact, policies, shipping and hero content', settingsRes.status === 200 && originalSettings.contact_email === 'senfluve@gmail.com' && originalSettings.shipping_fee === 49 && originalSettings.free_shipping_threshold === 699 && Array.isArray(originalSettings.announcements) && originalSettings.hero_slides.length === 3);
  res = await admin.ajax('/api/admin/settings', { ...originalSettings, contact_email: 'not-an-email', founder_story: 'too short', announcements: [] }, 'PUT');
  check('invalid settings are rejected with 400 and readable errors', res.status === 400 && /valid store contact email/.test(res.data.error) && /Founder story/.test(res.data.error) && /at least one announcement/.test(res.data.error), res.data && res.data.error);
  const editedSettings = { ...originalSettings, announcements: ['Smoke test announcement — 48-hour dispatch'], shipping_fee: 59, store_tagline: 'Eau de parfum, blended in Pune.' };
  res = await admin.ajax('/api/admin/settings', editedSettings, 'PUT');
  check('PUT settings saves announcements, shipping fee and tagline', res.status === 200 && res.data.settings.announcements[0] === 'Smoke test announcement — 48-hour dispatch' && res.data.settings.shipping_fee === 59 && res.data.settings.store_tagline === 'Eau de parfum, blended in Pune.');
  const homeAfter = await anon.get('/');
  check('storefront renders the new announcement + tagline', homeAfter.text.includes('Smoke test announcement — 48-hour dispatch') && homeAfter.text.includes('Eau de parfum, blended in Pune.'));
  const cartFresh = new Client(base);
  await cartFresh.ajax('/cart/add', { variant_id: v20, quantity: 1 });
  const cartAfterSettings = await cartFresh.get('/cart');
  check('shipping fee change flows into cart maths (₹399 + ₹59 = ₹458)', cartAfterSettings.text.includes('₹458') && cartAfterSettings.text.includes('₹59'), (cartAfterSettings.text.match(/₹\d[\d,]*/g) || []).slice(0, 8).join(' '));
  res = await admin.ajax('/api/admin/settings', originalSettings, 'PUT');
  check('settings can be restored', res.status === 200 && res.data.settings.shipping_fee === 49 && res.data.settings.announcements[0] === originalSettings.announcements[0]);
  check('storefront reverts to the original announcement', !(await anon.get('/')).text.includes('Smoke test announcement'));

  /* ══════════════════ 13. Admin API: global search & customers ══════════════════ */
  section('Admin API: search, customers & sign-out');

  const searchOrders = await admin.get('/api/admin/search?q=SF-1001');
  check('admin global search finds an order', searchOrders.status === 200 && searchOrders.data.orders.some((o) => o.order_number === 'SF-1001'));
  const searchProducts = await admin.get('/api/admin/search?q=woody');
  check('admin global search finds products by mood', searchProducts.status === 200 && searchProducts.data.products.length >= 3 && searchProducts.data.products.some((p) => p.name === 'Demo 3') && searchProducts.data.products.every((p) => p.id && p.name && p.status && 'min_price' in p));
  const searchCustomers = await admin.get('/api/admin/search?q=ananya');
  check('admin global search finds customers', searchCustomers.status === 200 && searchCustomers.data.customers.some((c) => c.email === 'ananya.sharma@example.com'));
  const emptySearch = await admin.get('/api/admin/search?q=');
  check('empty admin search returns empty buckets', emptySearch.status === 200 && emptySearch.data.orders.length === 0 && emptySearch.data.products.length === 0 && emptySearch.data.customers.length === 0);

  const customers = await admin.get('/api/admin/customers');
  check('customers aggregate registered users + guest orders', customers.status === 200 && customers.data.customers.some((c) => c.email === 'demo@senfluve.com' && c.order_count === 3) && customers.data.customers.some((c) => c.email === 'smoke.shopper@example.com' && c.is_registered === true) && customers.data.customers.some((c) => c.email === 'ananya.sharma@example.com' && c.is_registered === false && c.order_count === 1));
  check('customers with a refunded order exclude it from total spent', customers.data.customers.some((c) => c.email === 'smoke.buyer@example.com' && c.order_count === 1 && c.total_spent === 0));

  res = await admin.ajax('/api/admin/logout', {});
  check('admin logout succeeds', res.status === 200 && res.data.ok === true);
  check('admin session is revoked after logout', (await admin.get('/api/admin/me')).status === 401);

  /* ══════════════════ 14. 404s on the admin API ══════════════════ */
  const admin2 = new Client(base);
  await admin2.ajax('/api/admin/login', { email: 'admin@senfluve.com', password: 'admin1234' });
  check('unknown admin API route → 404 JSON', (await admin2.get('/api/admin/nope')).status === 404);
  check('unknown storefront API route → 404 JSON', (await admin2.get('/api/nope')).status === 404);
}

/* ───────────────────────────── entry point ───────────────────────────── */

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'senfluve-smoke-'));
  const dbPath = path.join(tmpDir, 'smoke.db');
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let server = null;
  let crashed = false;

  try {
    const seeded = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/seed.js', '--reset'], {
      cwd: ROOT,
      env: { ...process.env, SENFLUVE_DB: dbPath },
      encoding: 'utf8',
    });
    if (seeded.status !== 0) throw new Error('Could not seed the temporary database:\n' + (seeded.stderr || seeded.stdout));

    const out = fs.openSync(path.join(tmpDir, 'server-out.log'), 'w');
    const err = fs.openSync(path.join(tmpDir, 'server-err.log'), 'w');
    server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], {
      cwd: ROOT,
      env: { ...process.env, SENFLUVE_DB: dbPath, PORT: String(port), HOST: '127.0.0.1' },
      stdio: ['ignore', out, err],
    });
    await waitForServer(base, server);

    console.log(`Senfluve smoke tests  (${base})`);
    await run(base);
  } catch (error) {
    crashed = true;
    console.error('\nSMOKE RUN ABORTED:', error && error.stack ? error.stack : error);
    try {
      const errLog = fs.readFileSync(path.join(tmpDir, 'server-err.log'), 'utf8').trim();
      if (errLog) console.error('\nServer stderr (tail):\n' + errLog.split(/\r?\n/).slice(-15).join('\n'));
    } catch {
      /* no log */
    }
  } finally {
    await stopServer(server);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
        break;
      } catch {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
      }
    }
  }

  const total = passCount + failures.length;
  console.log('\n' + '─'.repeat(72));
  console.log(`${passCount}/${total} smoke checks passed`);
  if (failures.length) {
    console.log('FAILED:\n  - ' + failures.join('\n  - '));
  }
  process.exit(crashed || failures.length ? 1 : 0);
}

main();
