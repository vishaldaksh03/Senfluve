'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const {
  openDatabase,
  isSeeded,
  get,
  run,
} = require('./src/lib/db');
const {
  sendHtml,
  sendJson,
  sendText,
  redirect,
  parseBody,
  wantsJson,
} = require('./src/lib/http');
const auth = require('./src/lib/auth');
const {
  MOODS,
  FOR_WHOM,
  listProducts,
  getProductBySlug,
  getDiscoverySet,
  getPublishedReviews,
} = require('./src/lib/catalog');
const {
  getCart,
  addItem,
  setItemQuantity,
  removeItem,
  clearCart,
} = require('./src/lib/cart');
const {
  createOrder,
  getOrderByNumber,
  listOrdersForUser,
  setOrderAccess,
  hasOrderAccess,
} = require('./src/lib/orders');
const { getSiteSettings, updateSiteSettings, getSiteUrl, showDemoCredentials } = require('./src/lib/content');
const { seedDatabase } = require('./src/seed');
const { getSessionUser, hashPassword, verifyPassword, logout: authLogout } = require('./src/lib/auth');
const { handleAdminApi } = require('./src/admin-api');
const { bottleSvg, moodSvg, normalizeHex } = require('./src/lib/art');
const { renderCartDrawer } = require('./src/views/components');
const {
  homePage,
  shopPage,
  productPage,
  cartPage,
  aboutPage,
  contactPage,
  checkoutPage,
  orderPage,
  accountPage,
  policyPage,
  searchPage,
  notFoundPage,
  INDIAN_STATES,
} = require('./src/views/pages');
const { escapeHtml, formatINR, nowIso, isEmail, isPhone, isPincode, truncate } = require('./src/lib/util');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const ADMIN_INDEX = path.join(PUBLIC_DIR, 'admin', 'index.html');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/* ───────────────────────── helpers ───────────────────────── */

function setBaseHeaders(res) {
  for (const [key, value] of Object.entries(BASE_HEADERS)) res.setHeader(key, value);
}

/* Public origin used in canonical links, JSON-LD, robots.txt and the sitemap.
   Prefers SITE_URL (e.g. https://senfluve.com); otherwise derives it from the request
   so the app also works behind a proxy or on a temporary hostname. */
function requestOrigin(req) {
  const configured = getSiteUrl();
  if (configured) return configured;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const proto = forwardedProto === 'https' || req.socket.encrypted ? 'https' : 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

/* Client address used for login throttling. Forwarded headers are only trusted when the app
   runs behind a reverse proxy / platform router (TRUST_PROXY=1). */
function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return req.socket.remoteAddress || 'local';
}

function html(res, status, body, headers = {}) {
  sendHtml(res, status, body, { 'Cache-Control': 'no-store', ...headers });
}

function safeLocalPath(value, fallback = '/') {
  const raw = String(value || '').trim();
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  if (raw.startsWith('/admin') || raw.startsWith('/api/')) return fallback;
  return raw.slice(0, 500);
}

function refererPath(req, fallback = '/') {
  const ref = req.headers.referer || '';
  if (!ref) return fallback;
  try {
    const url = new URL(ref);
    if (url.host !== req.headers.host) return fallback;
    return safeLocalPath(url.pathname + url.search, fallback);
  } catch {
    return fallback;
  }
}

function isFetch(req) {
  return wantsJson(req) || (req.headers['x-requested-with'] || '').toLowerCase() === 'fetch';
}

function readSession(req) {
  const user = getSessionUser(req);
  return user || null;
}

function flashFromQuery(url) {
  return {
    ok: ['registered', 'loggedin', 'loggedout'].includes(url.searchParams.get('ok')) ? url.searchParams.get('ok') : '',
    error: ['login', 'register', 'exists', 'lookup'].includes(url.searchParams.get('error'))
      ? url.searchParams.get('error')
      : '',
  };
}

/* ───────────────────────── static files ───────────────────────── */

function serveStatic(req, res, pathname) {
  if (!pathname.startsWith('/assets/')) return false;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendText(res, 400, 'Bad request');
    return true;
  }
  const relative = decoded.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    sendText(res, 403, 'Forbidden');
    return true;
  }
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const isFont = ext === '.woff2';
  const longCache = isFont || ext === '.jpg' || ext === '.png' || ext === '.svg';
  const headers = {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': longCache ? 'public, max-age=604800' : 'public, max-age=300',
    ...BASE_HEADERS,
  };
  if (req.method === 'HEAD') {
    res.writeHead(200, headers);
    res.end();
    return true;
  }
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
  return true;
}

/* ───────────────────────── media routes ───────────────────────── */

function serveMedia(req, res, url) {
  const bottle = url.pathname.match(/^\/media\/bottle\/([a-z0-9-]+)\.svg$/);
  if (bottle) {
    const product = getProductBySlug(bottle[1]);
    // Admin editor previews unsaved products with ?color=&name= overrides.
    const colorOverride = url.searchParams.get('color');
    if (!product && !colorOverride) {
      sendText(res, 404, 'Not found');
      return true;
    }
    const view = url.searchParams.get('view') || 1;
    const svg = bottleSvg(
      {
        type: product ? product.type : url.searchParams.get('type') === 'set' ? 'set' : 'perfume',
        bottle_color: colorOverride ? normalizeHex(colorOverride, product ? product.bottle_color : '#C9A96E') : product.bottle_color,
        name: product
          ? product.type === 'set'
            ? 'Discovery Set'
            : product.name
          : String(url.searchParams.get('name') || 'Senfluve').slice(0, 60),
        variants: product ? product.variants : [],
      },
      view
    );
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      ...BASE_HEADERS,
    });
    res.end(svg);
    return true;
  }
  const mood = url.pathname.match(/^\/media\/mood\/([a-z]+)\.svg$/);
  if (mood) {
    const name = mood[1].charAt(0).toUpperCase() + mood[1].slice(1);
    if (!MOODS.includes(name)) {
      sendText(res, 404, 'Not found');
      return true;
    }
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
      ...BASE_HEADERS,
    });
    res.end(moodSvg(name));
    return true;
  }
  return false;
}

/* ───────────────────────── storefront GET routes ───────────────────────── */

// A tiny request-scoped context is passed explicitly rather than through globals.
function makeContext(req) {
  const user = readSession(req);
  return { user, cart: getCart(req) };
}

function handleStorefront(req, res, url, ctx) {
  const pathname = url.pathname;
  const { user, cart } = ctx;
  const site = { ...getSiteSettings(), url: requestOrigin(req) };
  const base = { site, cart, user };

  if (pathname === '/') {
    const subscribed = url.searchParams.get('newsletter') === 'subscribed';
    return html(res, 200, homePage({ ...base, subscribed }));
  }

  if (pathname === '/shop') {
    return html(res, 200, shopPage({ ...base, params: url.searchParams }));
  }

  const productMatch = pathname.match(/^\/product\/([a-z0-9-]+)\/?$/);
  if (productMatch) {
    const product = getProductBySlug(productMatch[1]);
    if (!product) return html(res, 404, notFoundPage(base));
    return html(res, 200, productPage({ ...base, product }));
  }

  if (pathname === '/cart') {
    return html(res, 200, cartPage(base));
  }

  if (pathname === '/about') {
    return html(res, 200, aboutPage(base));
  }

  if (pathname === '/contact') {
    return html(res, 200, contactPage(base));
  }

  if (pathname === '/search') {
    return html(res, 200, searchPage({ ...base, q: url.searchParams.get('q') || '' }));
  }

  if (pathname === '/checkout') {
    if (!cart.items.length) return redirect(res, '/cart');
    return html(res, 200, checkoutPage(base));
  }

  if (pathname === '/account') {
    const flash = flashFromQuery(url);
    const orders = user ? listOrdersForUser(user) : [];
    return html(
      res,
      200,
      accountPage({
        ...base,
        orders,
        ok: flash.ok,
        error: flash.error,
        values: {
          login_email: '',
          reg_name: '',
          reg_email: '',
          reg_phone: '',
          track_number: '',
          track_email: '',
        },
      })
    );
  }

  const orderMatch = pathname.match(/^\/orders\/([A-Za-z0-9-]+)\/?$/);
  if (orderMatch) {
    const order = getOrderByNumber(decodeURIComponent(orderMatch[1]));
    if (!order) return html(res, 404, notFoundPage(base));
    if (!hasOrderAccess(req, order, user)) return redirect(res, '/account?error=lookup#track');
    return html(res, 200, orderPage({ ...base, order, isNew: url.searchParams.get('new') === '1' }));
  }

  const policyMatch = pathname.match(/^\/policies\/(privacy|terms|shipping|refund)\/?$/);
  if (policyMatch) {
    return html(res, 200, policyPage({ ...base, key: policyMatch[1] }));
  }

  // Lightweight health probe for Render / load balancers / containers.
  if (pathname === '/healthz') {
    return sendText(res, 200, 'ok', { 'Cache-Control': 'no-store' });
  }

  if (pathname === '/robots.txt') {
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      'Disallow: /cart',
      'Disallow: /checkout',
      'Disallow: /account',
      'Disallow: /orders/',
      'Disallow: /search',
      '',
      `Sitemap: ${requestOrigin(req)}/sitemap.xml`,
      '',
    ].join('\n');
    return sendText(res, 200, body, { 'Cache-Control': 'public, max-age=3600' });
  }

  if (pathname === '/sitemap.xml') {
    const origin = requestOrigin(req);
    const products = listProducts();
    const urls = ['/', '/shop', '/about', '/contact', '/policies/privacy', '/policies/terms', '/policies/shipping', '/policies/refund']
      .concat(products.map((p) => `/product/${p.slug}`));
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${escapeHtml(origin + u)}</loc></url>`)
      .join('\n')}\n</urlset>\n`;
    return sendText(res, 200, body, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
  }

  return null;
}

/* ───────────────────────── storefront POST routes ───────────────────────── */

function cartPayload(cart, message = '') {
  return {
    ok: true,
    cart: {
      count: cart.count,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      qualifies_free_shipping: cart.qualifies_free_shipping,
      free_shipping_remaining: cart.free_shipping_remaining,
    },
    drawerHtml: renderCartDrawer(cart),
    message,
  };
}

function cartError(res, error, cart) {
  const status = error.statusCode || 400;
  const message = error.message || 'Could not update your bag.';
  const current = cart || null;
  return sendJson(res, status, {
    ok: false,
    error: message,
    cart: current ? { count: current.count, subtotal: current.subtotal } : undefined,
  });
}

async function handleCartPost(req, res, url) {
  const pathname = url.pathname;
  const { fields } = await parseBody(req);
  const ajax = isFetch(req);
  try {
    if (pathname === '/cart/add') {
      const variantId = Number(fields.variant_id);
      const quantity = Math.max(1, Math.min(10, Math.floor(Number(fields.quantity) || 1)));
      const cart = addItem(req, res, variantId, quantity);
      const added = cart.items.find((i) => i.variant_id === variantId);
      const message = added ? `${added.name} (${added.variant_label}) added to your bag.` : 'Added to your bag.';
      if (ajax) return sendJson(res, 200, cartPayload(cart, message));
      if (fields.buy_now) return redirect(res, '/checkout');
      return redirect(res, refererPath(req, '/cart'));
    }

    if (pathname === '/cart/update') {
      const cart = setItemQuantity(req, res, fields.variant_id, fields.quantity);
      if (ajax) return sendJson(res, 200, cartPayload(cart, 'Bag updated.'));
      return redirect(res, '/cart');
    }

    if (pathname === '/cart/remove') {
      const cart = removeItem(req, res, fields.variant_id);
      if (ajax) return sendJson(res, 200, cartPayload(cart, 'Item removed from your bag.'));
      return redirect(res, '/cart');
    }
  } catch (error) {
    if (ajax) return cartError(res, error, getCart(req));
    return redirect(res, refererPath(req, '/cart'));
  }
  return false;
}

async function handleNewsletterPost(req, res) {
  const { fields } = await parseBody(req);
  const email = String(fields.email || '').trim().toLowerCase();
  const ajax = isFetch(req);
  if (!isEmail(email) || email.length > 150) {
    if (ajax) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    return redirect(res, '/?newsletter=invalid#newsletter');
  }
  try {
    run('INSERT INTO subscribers (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING', [email, nowIso()]);
  } catch (error) {
    console.error('[newsletter]', error);
    if (ajax) return sendJson(res, 500, { ok: false, error: 'We could not save your subscription just now. Please try again.' });
    return redirect(res, '/?newsletter=error#newsletter');
  }
  if (ajax) return sendJson(res, 200, { ok: true, message: 'You’re on the list. Look out for our next letter.' });
  return redirect(res, '/?newsletter=subscribed#newsletter');
}

function validateContact(fields) {
  const values = {
    name: String(fields.name || '').trim().slice(0, 100),
    email: String(fields.email || '').trim().slice(0, 150),
    phone: String(fields.phone || '').trim().slice(0, 20),
    order_number: String(fields.order_number || '').trim().slice(0, 30),
    message: String(fields.message || '').trim().slice(0, 2000),
  };
  const errors = {};
  if (values.name.length < 2) errors.name = 'Please tell us your name.';
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address.';
  if (values.phone && !isPhone(values.phone)) errors.phone = 'Enter a valid phone number, or leave it blank.';
  if (values.message.length < 5) errors.message = 'Please add a short message so we can help.';
  return { values, errors };
}

async function handleContactPost(req, res, ctx) {
  const { fields } = await parseBody(req);
  const ajax = isFetch(req);
  const { values, errors } = validateContact(fields);
  if (Object.keys(errors).length) {
    if (ajax) return sendJson(res, 422, { ok: false, error: 'Please check the highlighted fields.', errors });
    const site = getSiteSettings();
    return html(res, 422, contactPage({ site, cart: getCart(req), user: ctx.user, values, errors }));
  }
  try {
    run(
      'INSERT INTO contact_messages (name, email, phone, order_number, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [values.name, values.email, values.phone, values.order_number, values.message, 'new', nowIso()]
    );
  } catch (error) {
    console.error('[contact]', error);
    if (ajax) return sendJson(res, 500, { ok: false, error: 'We could not send your message just now. Please try again.' });
    return html(res, 500, contactPage({ site: getSiteSettings(), cart: getCart(req), user: ctx.user, values, errors: { _form: 'We could not send your message. Please try again.' } }));
  }
  if (ajax) {
    return sendJson(res, 200, {
      ok: true,
      message: 'Thank you — your message is with us. We’ll reply by email.',
    });
  }
  const site = getSiteSettings();
  return html(res, 200, contactPage({ site, cart: getCart(req), user: ctx.user, sent: true }));
}

function validateCheckout(fields) {
  const values = {
    email: String(fields.email || '').trim().slice(0, 150),
    phone: String(fields.phone || '').trim().slice(0, 20),
    first_name: String(fields.first_name || '').trim().slice(0, 60),
    last_name: String(fields.last_name || '').trim().slice(0, 60),
    address1: String(fields.address1 || '').trim().slice(0, 180),
    address2: String(fields.address2 || '').trim().slice(0, 180),
    city: String(fields.city || '').trim().slice(0, 80),
    state: String(fields.state || '').trim(),
    pincode: String(fields.pincode || '').trim(),
    notes: String(fields.notes || '').trim().slice(0, 800),
    payment_method: fields.payment_method === 'upi' ? 'upi' : 'cod',
  };
  const errors = {};
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address for order updates.';
  if (!isPhone(values.phone)) errors.phone = 'Enter a valid 10-digit mobile number.';
  if (values.first_name.length < 2) errors.first_name = 'Enter your first name.';
  if (values.last_name.length < 1) errors.last_name = 'Enter your last name.';
  if (values.address1.length < 5) errors.address1 = 'Enter your flat, house number and street.';
  if (values.city.length < 2) errors.city = 'Enter your city.';
  if (!INDIAN_STATES.includes(values.state)) errors.state = 'Choose your state.';
  if (!isPincode(values.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code.';
  return { values, errors };
}

async function handleCheckoutPost(req, res, ctx) {
  const { fields } = await parseBody(req);
  const cart = getCart(req);
  const site = getSiteSettings();
  if (!cart.items.length) {
    if (isFetch(req)) return sendJson(res, 409, { ok: false, error: 'Your bag is empty.', redirect: '/cart' });
    return redirect(res, '/cart');
  }
  const { values, errors } = validateCheckout(fields);
  if (Object.keys(errors).length) {
    if (isFetch(req)) return sendJson(res, 422, { ok: false, error: 'Please check the highlighted fields.', errors });
    return html(res, 422, checkoutPage({ site, cart, user: ctx.user, values, errors }));
  }

  try {
    const orderId = createOrder({
      user_id: ctx.user ? ctx.user.id : null,
      email: values.email,
      phone: values.phone,
      first_name: values.first_name,
      last_name: values.last_name,
      address1: values.address1,
      address2: values.address2,
      city: values.city,
      state: values.state,
      pincode: values.pincode,
      country: 'India',
      notes: values.notes,
      payment_method: values.payment_method,
      paymentStatus: 'pending',
      items: cart.items.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        name: item.name,
        slug: item.slug,
        variant_label: item.variant_label,
        ml: item.ml,
        unit_price: item.unit_price,
        quantity: item.quantity,
        bottle_color: item.bottle_color,
        image: item.image,
      })),
    });
    const orderRow = get('SELECT order_number FROM orders WHERE id = ?', [orderId]);
    setOrderAccess(res, orderId);
    clearCart(res);
    const destination = `/orders/${encodeURIComponent(orderRow.order_number)}?new=1`;
    if (isFetch(req)) return sendJson(res, 200, { ok: true, order_number: orderRow.order_number, redirect: destination });
    return redirect(res, destination);
  } catch (error) {
    console.error('[checkout]', error);
    if (isFetch(req)) {
      return sendJson(res, error.statusCode || 500, {
        ok: false,
        error: error.message || 'We could not place your order just now. Please try again.',
      });
    }
    return html(
      res,
      error.statusCode || 500,
      checkoutPage({
        site,
        cart: getCart(req),
        user: ctx.user,
        values,
        errors: { _form: error.message || 'We could not place your order just now. Please try again.' },
      })
    );
  }
}

const accountAttempts = new Map();

async function handleAccountPost(req, res, url) {
  const pathname = url.pathname;

  if (pathname === '/account/login') {
    const { fields } = await parseBody(req);
    const email = String(fields.email || '').trim().toLowerCase();
    const password = String(fields.password || '');
    const ip = clientIp(req);
    const attempt = accountAttempts.get(ip) || { count: 0, resetAt: 0 };
    if (attempt.resetAt > Date.now() && attempt.count >= 20) return redirect(res, '/account?error=login');
    const user = get('SELECT * FROM users WHERE email = ? COLLATE NOCASE', [email]);
    const valid = user && verifyPassword(password, user.password_hash);
    if (!valid) {
      const count = (attempt.resetAt > Date.now() ? attempt.count : 0) + 1;
      accountAttempts.set(ip, { count, resetAt: (attempt.resetAt > Date.now() ? attempt.resetAt : Date.now()) + 10 * 60 * 1000 });
      return redirect(res, '/account?error=login');
    }
    accountAttempts.delete(ip);
    const session = auth.createSession(user.id);
    auth.setSessionCookie(res, session.token, session.expiresAt);
    return redirect(res, '/account?ok=loggedin');
  }

  if (pathname === '/account/register') {
    const { fields } = await parseBody(req);
    const name = String(fields.name || '').trim().slice(0, 100);
    const email = String(fields.email || '').trim().toLowerCase().slice(0, 150);
    const phone = String(fields.phone || '').trim().slice(0, 20);
    const password = String(fields.password || '');
    if (name.length < 2 || !isEmail(email) || password.length < 8 || (phone && !isPhone(phone))) {
      return redirect(res, '/account?error=register');
    }
    const existing = get('SELECT id FROM users WHERE email = ? COLLATE NOCASE', [email]);
    if (existing) return redirect(res, '/account?error=exists');
    try {
      const result = run(
        'INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, phone, hashPassword(password), 'customer', nowIso()]
      );
      const session = auth.createSession(Number(result.lastInsertRowid));
      auth.setSessionCookie(res, session.token, session.expiresAt);
      return redirect(res, '/account?ok=registered');
    } catch (error) {
      console.error('[register]', error);
      return redirect(res, '/account?error=exists');
    }
  }

  if (pathname === '/account/logout') {
    authLogout(req, res);
    return redirect(res, '/account?ok=loggedout');
  }

  if (pathname === '/account/lookup') {
    const { fields } = await parseBody(req);
    const number = String(fields.order_number || '').trim();
    const email = String(fields.email || '').trim().toLowerCase();
    const order = number ? getOrderByNumber(number) : null;
    if (!order || String(order.email).toLowerCase() !== email) {
      return redirect(res, '/account?error=lookup#track');
    }
    setOrderAccess(res, order.id);
    return redirect(res, `/orders/${encodeURIComponent(order.order_number)}`);
  }

  return null;
}

/* ───────────────────────── API routes (storefront) ───────────────────────── */

function handleStoreApi(req, res, url) {
  if (url.pathname === '/api/search' && req.method === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 80);
    if (!q) return sendJson(res, 200, { query: '', products: [] });
    const needle = q.toLowerCase();
    const products = listProducts({ q })
      .slice(0, 6)
      .map((p) => ({
        name: p.name,
        slug: p.slug,
        image: p.cover_image,
        tagline: p.tagline,
        meta: [p.for_whom, p.mood].filter(Boolean).join(' · '),
        price: p.min_price,
        price_label: formatINR(p.min_price),
      }));
    return sendJson(res, 200, { query: needle, products });
  }
  return false;
}

/* ───────────────────────── main handler ───────────────────────── */

async function handler(req, res) {
  setBaseHeaders(res);
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return sendText(res, 400, 'Bad request');
  }
  const pathname = url.pathname;
  const method = req.method || 'GET';

  // Static assets
  if (serveStatic(req, res, pathname)) return;

  // Media
  if ((method === 'GET' || method === 'HEAD') && pathname.startsWith('/media/')) {
    if (serveMedia(req, res, url)) return;
    return sendText(res, 404, 'Not found');
  }

  // Admin SPA
  if (pathname === '/admin' || pathname === '/admin/' || (pathname.startsWith('/admin/') && !pathname.startsWith('/admin/api'))) {
    if (method !== 'GET' && method !== 'HEAD') return sendText(res, 405, 'Method not allowed');
    try {
      // The admin SPA hides demo-credential hints when the shell is served with data-demo="false".
      const page = fs
        .readFileSync(ADMIN_INDEX, 'utf8')
        .replace('<body>', `<body data-demo="${showDemoCredentials() ? 'true' : 'false'}">`);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...BASE_HEADERS });
      return res.end(method === 'HEAD' ? undefined : page);
    } catch {
      return sendText(res, 503, 'Admin panel is not built yet.');
    }
  }

  // Admin API
  if (pathname.startsWith('/api/admin/') || pathname === '/api/admin') {
    const handled = await handleAdminApi(req, res, url);
    if (handled !== false) return;
    return sendJson(res, 404, { error: 'Not found.' });
  }

  // Storefront JSON API
  if (pathname.startsWith('/api/')) {
    const handled = handleStoreApi(req, res, url);
    if (handled !== false) return;
    return sendJson(res, 404, { error: 'Not found.' });
  }

  // Cart POSTs
  if (method === 'POST' && ['/cart/add', '/cart/update', '/cart/remove'].includes(pathname)) {
    try {
      const handled = await handleCartPost(req, res, url);
      if (handled !== false) return;
    } catch (error) {
      console.error('[cart]', error);
      if (isFetch(req)) return cartError(res, error, getCart(req));
      return redirect(res, refererPath(req, '/cart'));
    }
  }

  if (method === 'POST' && pathname === '/newsletter') {
    try {
      await handleNewsletterPost(req, res);
    } catch (error) {
      console.error('[newsletter]', error);
      if (isFetch(req)) sendJson(res, 500, { ok: false, error: 'Please try again.' });
      else redirect(res, '/#newsletter');
    }
    return;
  }

  const ctx = makeContext(req);

  if (method === 'POST' && pathname === '/contact') {
    try {
      await handleContactPost(req, res, ctx);
    } catch (error) {
      console.error('[contact]', error);
      if (isFetch(req)) sendJson(res, 500, { ok: false, error: 'Please try again.' });
      else redirect(res, '/contact');
    }
    return;
  }

  if (method === 'POST' && pathname === '/checkout') {
    try {
      await handleCheckoutPost(req, res, ctx);
    } catch (error) {
      console.error('[checkout outer]', error);
      if (isFetch(req)) sendJson(res, 500, { ok: false, error: 'Please try again.' });
      else redirect(res, '/cart');
    }
    return;
  }

  if (method === 'POST' && pathname.startsWith('/account/')) {
    try {
      const handled = await handleAccountPost(req, res, url);
      if (handled !== false) return;
    } catch (error) {
      console.error('[account]', error);
      return redirect(res, '/account?error=login');
    }
  }

  if (method === 'GET' || method === 'HEAD') {
    try {
      const handled = handleStorefront(req, res, url, ctx);
      if (handled !== null) return;
    } catch (error) {
      console.error('[storefront]', error);
      return html(
        res,
        500,
        `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Something went wrong — Senfluve</title><link rel="stylesheet" href="/assets/css/store.css"></head><body><main class="error-fallback"><span class="eyebrow">Senfluve</span><h1>Something didn’t go to plan.</h1><p>Please refresh the page or <a href="/">return home</a>.</p></main></body></html>`
      );
    }
  }

  if (method === 'GET' || method === 'HEAD') {
    return html(res, 404, notFoundPage({ site: { ...getSiteSettings(), url: requestOrigin(req) }, cart: ctx.cart, user: ctx.user }));
  }

  return sendText(res, 405, 'Method not allowed');
}

/* ───────────────────────── boot ───────────────────────── */

function boot() {
  openDatabase();
  if (!isSeeded()) {
    // First boot on a fresh host/volume: create the schema and seed the demo catalogue.
    seedDatabase();
    console.log('Database was empty — seeded the demo catalogue.');
  }
  const server = http.createServer((req, res) => {
    handler(req, res).catch((error) => {
      console.error('[unhandled]', error);
      if (!res.headersSent) sendText(res, 500, 'Internal server error');
      else res.end();
    });
  });
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Try PORT=3001 npm start`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    const origin = getSiteUrl() || `http://localhost:${PORT}`;
    const production = process.env.NODE_ENV === 'production';
    console.log(`Senfluve storefront  → ${origin}`);
    console.log(`Senfluve admin panel → ${origin}/admin`);
    if (production || process.env.ADMIN_PASSWORD) {
      console.log('Admin sign-in: use ADMIN_EMAIL / ADMIN_PASSWORD from your environment.');
    } else {
      console.log('Demo admin: admin@senfluve.com / admin1234');
    }
    if (!production) console.log('Demo customer: demo@senfluve.com / demo1234');
  });
}

if (require.main === module) boot();

module.exports = { handler, boot };
