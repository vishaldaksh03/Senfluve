'use strict';

const { all, get, run } = require('./lib/db');
const { parseBody, sendJson, wantsJson } = require('./lib/http');
const auth = require('./lib/auth');
const {
  MOODS,
  FOR_WHOM,
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllReviews,
} = require('./lib/catalog');
const {
  listOrders,
  getOrderById,
  updateOrder,
  getOverview,
  isSale,
} = require('./lib/orders');
const { getSiteSettings, updateSiteSettings } = require('./lib/content');
const { normalizeHex } = require('./lib/art');
const { nowIso, isEmail, truncate } = require('./lib/util');

const loginAttempts = new Map();

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function bool(value) {
  return value === true || value === 1 || value === '1' || value === 'on' || value === 'true';
}

function text(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

function safeLink(value, fallback = '/shop') {
  const link = String(value ?? '').trim().slice(0, 300);
  if (!link) return fallback;
  if (link.startsWith('/') && !link.startsWith('//')) return link;
  if (link.startsWith('#')) return link;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(link)) return link;
  return fallback;
}

function normalizeProductInput(body) {
  const errors = [];
  const name = text(body.name, 100);
  if (!name) errors.push('Product name is required.');
  const type = body.type === 'set' ? 'set' : 'perfume';
  const mood = type === 'perfume' ? text(body.mood, 20) : '';
  if (type === 'perfume' && !MOODS.includes(mood)) errors.push('Choose a mood for a perfume.');
  const forWhom = FOR_WHOM.includes(body.for_whom) ? body.for_whom : 'Unisex';
  if (!FOR_WHOM.includes(body.for_whom)) errors.push('Choose who the fragrance is for.');

  const rawVariants = Array.isArray(body.variants) ? body.variants : [];
  const variants = rawVariants
    .map((variant, index) => {
      const label = text(variant.label, 30);
      const price = Math.round(Number(variant.price));
      const stock = Math.round(Number(variant.stock));
      const mlValue = variant.ml === '' || variant.ml == null ? null : Math.round(Number(variant.ml));
      return {
        id: variant.id ? Number(variant.id) : undefined,
        label,
        ml: Number.isFinite(mlValue) && mlValue !== null ? mlValue : null,
        price,
        stock,
        sku: text(variant.sku, 40),
        _index: index,
      };
    })
    .filter((variant) => variant.label || Number.isFinite(variant.price) || Number.isFinite(variant.stock));

  if (!variants.length) errors.push('Add at least one size or option.');
  for (const variant of variants) {
    if (!variant.label) errors.push(`Variant ${variant._index + 1}: label is required.`);
    if (!Number.isFinite(variant.price) || variant.price <= 0) errors.push(`Variant “${variant.label || variant._index + 1}”: enter a price greater than 0.`);
    if (!Number.isFinite(variant.stock) || variant.stock < 0) errors.push(`Variant “${variant.label || variant._index + 1}”: stock cannot be negative.`);
  }
  if (variants.length > 8) errors.push('A product can have up to 8 sizes/options.');

  let gallery = [];
  if (Array.isArray(body.gallery)) gallery = body.gallery;
  else if (typeof body.gallery === 'string') gallery = body.gallery.split(/[\n,]+/);
  gallery = gallery.map((item) => text(item, 500)).filter(Boolean).slice(0, 6);

  if (errors.length) throw new ApiError(400, errors.join(' '));

  return {
    name,
    slug: text(body.slug, 100) || undefined,
    tagline: text(body.tagline, 160),
    description: text(body.description, 3000),
    type,
    mood,
    for_whom: forWhom,
    top_notes: text(body.top_notes, 200),
    heart_notes: text(body.heart_notes, 200),
    base_notes: text(body.base_notes, 200),
    longevity: text(body.longevity, 60),
    bottle_color: normalizeHex(body.bottle_color, '#C9A96E'),
    badge: text(body.badge, 40),
    image: text(body.image, 500),
    gallery,
    status: body.status === 'draft' ? 'draft' : 'active',
    is_bestseller: bool(body.is_bestseller),
    is_discovery_set: bool(body.is_discovery_set),
    how_to_wear: text(body.how_to_wear, 1500),
    variants: variants.map(({ _index, ...variant }) => variant),
  };
}

function getCustomers() {
  const users = all("SELECT id, name, email, phone, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC");
  const orders = listOrders();
  const map = new Map();

  for (const user of users) {
    const key = user.email.toLowerCase();
    map.set(key, {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      city: '',
      state: '',
      is_registered: true,
      customer_since: user.created_at,
      orders: [],
      order_count: 0,
      total_spent: 0,
      last_order_at: null,
    });
  }
  for (const order of orders) {
    const key = order.email.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        name: `${order.first_name} ${order.last_name}`.trim(),
        email: order.email,
        phone: order.phone || '',
        city: order.city,
        state: order.state,
        is_registered: false,
        customer_since: order.created_at,
        orders: [],
        order_count: 0,
        total_spent: 0,
        last_order_at: null,
      });
    }
    const customer = map.get(key);
    customer.orders.push({
      id: order.id,
      order_number: order.order_number,
      total: order.total,
      created_at: order.created_at,
      payment_status: order.payment_status,
      fulfillment_status: order.fulfillment_status,
      item_count: order.item_count,
    });
    customer.order_count += 1;
    if (isSale(order)) customer.total_spent += order.total;
    if (!customer.last_order_at || order.created_at > customer.last_order_at) {
      customer.last_order_at = order.created_at;
      customer.city = customer.city || order.city;
      customer.state = customer.state || order.state;
      customer.phone = customer.phone || order.phone || '';
    }
    if (customer.is_registered) {
      customer.name = [...map.values()].find((c) => c.email.toLowerCase() === key)?.name || customer.name;
    }
  }
  return [...map.values()]
    .map((customer) => {
      customer.orders.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      customer.total_spent = Math.round(customer.total_spent);
      customer.location = [customer.city, customer.state].filter(Boolean).join(', ');
      return customer;
    })
    .sort((a, b) => {
      const aTime = a.last_order_at || a.customer_since;
      const bTime = b.last_order_at || b.customer_since;
      return aTime < bTime ? 1 : -1;
    });
}

function cleanSettingsInput(body) {
  const errors = [];
  const next = {};

  const email = text(body.contact_email, 150);
  if (!isEmail(email)) errors.push('Enter a valid store contact email.');
  next.contact_email = email;

  const phone = text(body.contact_phone, 30);
  if (phone.replace(/\D/g, '').length < 10) errors.push('Enter a valid store phone number.');
  next.contact_phone = phone;

  next.address = text(body.address, 400);
  if (!next.address) errors.push('Registered address is required.');

  next.grievance_name = text(body.grievance_name, 100);
  if (!next.grievance_name) errors.push('Grievance officer name is required.');

  next.grievance_email = text(body.grievance_email, 150);
  if (!isEmail(next.grievance_email)) errors.push('Enter a valid grievance officer email.');

  next.grievance_phone = text(body.grievance_phone, 30);
  if (next.grievance_phone.replace(/\D/g, '').length < 10) errors.push('Enter a valid grievance officer phone number.');

  next.store_tagline = text(body.store_tagline, 160);
  next.founder_story = text(body.founder_story, 2000);
  if (next.founder_story.length < 40) errors.push('Founder story should be at least a short paragraph.');
  next.about_intro = text(body.about_intro, 500);

  const shippingFee = Math.round(Number(body.shipping_fee));
  const threshold = Math.round(Number(body.free_shipping_threshold));
  if (!Number.isFinite(shippingFee) || shippingFee < 0 || shippingFee > 100000) errors.push('Shipping fee must be 0 or more.');
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1000000) errors.push('Free shipping threshold must be 0 or more.');
  next.shipping_fee = Number.isFinite(shippingFee) ? shippingFee : 0;
  next.free_shipping_threshold = Number.isFinite(threshold) ? threshold : 0;

  const announcements = Array.isArray(body.announcements) ? body.announcements : [];
  next.announcements = announcements.map((item) => text(item, 80)).filter(Boolean).slice(0, 8);
  if (!next.announcements.length) errors.push('Add at least one announcement.');

  const slides = Array.isArray(body.hero_slides) ? body.hero_slides : [];
  if (!slides.length) errors.push('Add at least one hero slide.');
  if (slides.length > 5) errors.push('Hero slideshow supports up to 5 slides.');
  next.hero_slides = slides.slice(0, 5).map((slide, index) => ({
    eyebrow: text(slide.eyebrow, 60),
    title: text(slide.title, 120),
    accent: text(slide.accent, 60),
    subtitle: text(slide.subtitle, 320),
    primary_label: text(slide.primary_label, 40),
    primary_link: safeLink(slide.primary_link, '/shop'),
    secondary_label: text(slide.secondary_label, 40),
    secondary_link: safeLink(slide.secondary_link, '/shop'),
    theme: ['ivory', 'dark', 'champagne'].includes(slide.theme) ? slide.theme : 'ivory',
    bottle_color: normalizeHex(slide.bottle_color, '#C9A96E'),
    image: text(slide.image, 500),
  }));
  for (const [index, slide] of next.hero_slides.entries()) {
    if (!slide.title) errors.push(`Hero slide ${index + 1}: title is required.`);
  }

  if (errors.length) throw new ApiError(400, errors.join(' '));
  return next;
}

async function handleAdminApi(req, res, url) {
  const pathname = url.pathname;
  const method = req.method;

  try {
    /* ---------- auth ---------- */
    if (pathname === '/api/admin/login' && method === 'POST') {
      // Behind a platform router / reverse proxy (TRUST_PROXY=1) use the forwarded client
      // address so one abusive visitor doesn't lock out every admin.
      const forwardedIp =
        process.env.TRUST_PROXY === '1' ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '';
      const ip = forwardedIp || req.socket.remoteAddress || 'local';
      const attempt = loginAttempts.get(ip) || { count: 0, resetAt: 0 };
      if (attempt.resetAt > Date.now() && attempt.count >= 10) {
        return sendJson(res, 429, { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' });
      }
      const { fields } = await parseBody(req);
      const email = text(fields.email, 150).toLowerCase();
      const password = String(fields.password || '');
      const user = get('SELECT * FROM users WHERE email = ? COLLATE NOCASE', [email]);
      const ok = user && user.role === 'admin' && auth.verifyPassword(password, user.password_hash);
      if (!ok) {
        const count = (attempt.resetAt > Date.now() ? attempt.count : 0) + 1;
        loginAttempts.set(ip, { count, resetAt: (attempt.resetAt > Date.now() ? attempt.resetAt : Date.now()) + 10 * 60 * 1000 });
        return sendJson(res, 401, { error: 'Incorrect email or password.' });
      }
      loginAttempts.delete(ip);
      const session = auth.createSession(user.id);
      auth.setSessionCookie(res, session.token, session.expiresAt);
      return sendJson(res, 200, { user: auth.publicUser(user) });
    }

    if (pathname === '/api/admin/logout' && method === 'POST') {
      auth.logout(req, res);
      return sendJson(res, 200, { ok: true });
    }

    const admin = auth.requireAdmin(req, res);
    if (pathname === '/api/admin/me' && method === 'GET') {
      if (!admin) return sendJson(res, 401, { error: 'Unauthorized' });
      return sendJson(res, 200, { user: auth.publicUser(admin) });
    }
    if (!admin) return sendJson(res, 401, { error: 'Unauthorized' });

    /* ---------- overview ---------- */
    if (pathname === '/api/admin/overview' && method === 'GET') {
      return sendJson(res, 200, getOverview(url.searchParams.get('range') || 30));
    }

    /* ---------- orders ---------- */
    if (pathname === '/api/admin/orders' && method === 'GET') {
      const orders = listOrders();
      const counts = {
        all: orders.length,
        unfulfilled: orders.filter((o) => o.fulfillment_status === 'unfulfilled').length,
        fulfilled: orders.filter((o) => o.fulfillment_status === 'fulfilled').length,
        cancelled: orders.filter((o) => o.fulfillment_status === 'cancelled').length,
        paid: orders.filter((o) => o.payment_status === 'paid').length,
        unpaid: orders.filter((o) => o.payment_status === 'pending').length,
        refunded: orders.filter((o) => o.payment_status === 'refunded').length,
      };
      return sendJson(res, 200, { orders, counts });
    }

    const orderMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
    if (orderMatch) {
      const orderId = Number(orderMatch[1]);
      if (method === 'GET') {
        const order = getOrderById(orderId);
        if (!order) return sendJson(res, 404, { error: 'Order not found.' });
        return sendJson(res, 200, { order });
      }
      if (method === 'PATCH') {
        const { fields } = await parseBody(req);
        const patch = {};
        if (fields.payment_status !== undefined) patch.payment_status = fields.payment_status;
        if (fields.fulfillment_status !== undefined) patch.fulfillment_status = fields.fulfillment_status;
        if (fields.tracking_number !== undefined) patch.tracking_number = fields.tracking_number;
        if (fields.admin_note !== undefined) patch.admin_note = fields.admin_note;
        updateOrder(orderId, patch, admin.name);
        return sendJson(res, 200, { order: getOrderById(orderId) });
      }
    }

    /* ---------- products ---------- */
    if (pathname === '/api/admin/products' && method === 'GET') {
      return sendJson(res, 200, { products: listProducts({ includeDraft: true, sort: 'newest' }) });
    }
    if (pathname === '/api/admin/products' && method === 'POST') {
      const { fields } = await parseBody(req);
      const data = normalizeProductInput(fields);
      const product = createProduct(data);
      return sendJson(res, 201, { product });
    }
    const productMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
    if (productMatch) {
      const productId = Number(productMatch[1]);
      const existing = get('SELECT id FROM products WHERE id = ?', [productId]);
      if (!existing) return sendJson(res, 404, { error: 'Product not found.' });
      if (method === 'PUT') {
        const { fields } = await parseBody(req);
        const data = normalizeProductInput(fields);
        const product = updateProduct(productId, data);
        return sendJson(res, 200, { product });
      }
      if (method === 'DELETE') {
        deleteProduct(productId);
        return sendJson(res, 200, { ok: true });
      }
    }

    /* ---------- customers ---------- */
    if (pathname === '/api/admin/customers' && method === 'GET') {
      return sendJson(res, 200, { customers: getCustomers() });
    }

    /* ---------- reviews ---------- */
    if (pathname === '/api/admin/reviews' && method === 'GET') {
      return sendJson(res, 200, {
        reviews: getAllReviews(),
        products: all('SELECT id, name, slug FROM products ORDER BY id'),
      });
    }
    if (pathname === '/api/admin/reviews' && method === 'POST') {
      const { fields } = await parseBody(req);
      const author = text(fields.author, 80);
      const bodyText = text(fields.body, 1200);
      const rating = Math.round(Number(fields.rating));
      const productId = fields.product_id ? Number(fields.product_id) : null;
      if (!author) throw new ApiError(400, 'Reviewer name is required.');
      if (bodyText.length < 5) throw new ApiError(400, 'Review text is required.');
      if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be between 1 and 5.');
      if (productId) {
        const product = get('SELECT id FROM products WHERE id = ?', [productId]);
        if (!product) throw new ApiError(400, 'Selected product does not exist.');
      }
      const result = run(
        `INSERT INTO reviews (product_id, author, location, rating, title, body, status, featured, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          author,
          text(fields.location, 80),
          rating,
          text(fields.title, 120),
          bodyText,
          fields.status === 'hidden' ? 'hidden' : 'published',
          bool(fields.featured) ? 1 : 0,
          nowIso(),
        ]
      );
      return sendJson(res, 201, { review: get('SELECT * FROM reviews WHERE id = ?', [Number(result.lastInsertRowid)]) });
    }
    const reviewMatch = pathname.match(/^\/api\/admin\/reviews\/(\d+)$/);
    if (reviewMatch) {
      const reviewId = Number(reviewMatch[1]);
      const existing = get('SELECT * FROM reviews WHERE id = ?', [reviewId]);
      if (!existing) return sendJson(res, 404, { error: 'Review not found.' });
      if (method === 'PATCH') {
        const { fields } = await parseBody(req);
        const updates = [];
        const params = [];
        if (fields.status !== undefined) {
          if (!['published', 'hidden'].includes(fields.status)) throw new ApiError(400, 'Invalid review status.');
          updates.push('status = ?');
          params.push(fields.status);
        }
        if (fields.featured !== undefined) {
          updates.push('featured = ?');
          params.push(bool(fields.featured) ? 1 : 0);
        }
        if (fields.title !== undefined) {
          updates.push('title = ?');
          params.push(text(fields.title, 120));
        }
        if (fields.body !== undefined) {
          updates.push('body = ?');
          params.push(text(fields.body, 1200));
        }
        if (fields.rating !== undefined) {
          const rating = Math.round(Number(fields.rating));
          if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be between 1 and 5.');
          updates.push('rating = ?');
          params.push(rating);
        }
        if (updates.length) {
          params.push(reviewId);
          run(`UPDATE reviews SET ${updates.join(', ')} WHERE id = ?`, params);
        }
        return sendJson(res, 200, { review: get('SELECT * FROM reviews WHERE id = ?', [reviewId]) });
      }
      if (method === 'DELETE') {
        run('DELETE FROM reviews WHERE id = ?', [reviewId]);
        return sendJson(res, 200, { ok: true });
      }
    }

    /* ---------- messages ---------- */
    if (pathname === '/api/admin/messages' && method === 'GET') {
      return sendJson(res, 200, { messages: all('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC') });
    }
    const messageMatch = pathname.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (messageMatch) {
      const messageId = Number(messageMatch[1]);
      const existing = get('SELECT id FROM contact_messages WHERE id = ?', [messageId]);
      if (!existing) return sendJson(res, 404, { error: 'Message not found.' });
      if (method === 'PATCH') {
        const { fields } = await parseBody(req);
        if (!['new', 'read', 'closed'].includes(fields.status)) throw new ApiError(400, 'Invalid message status.');
        run('UPDATE contact_messages SET status = ? WHERE id = ?', [fields.status, messageId]);
        return sendJson(res, 200, { message: get('SELECT * FROM contact_messages WHERE id = ?', [messageId]) });
      }
      if (method === 'DELETE') {
        run('DELETE FROM contact_messages WHERE id = ?', [messageId]);
        return sendJson(res, 200, { ok: true });
      }
    }

    /* ---------- subscribers ---------- */
    if (pathname === '/api/admin/subscribers' && method === 'GET') {
      return sendJson(res, 200, { subscribers: all('SELECT * FROM subscribers ORDER BY created_at DESC, id DESC') });
    }
    const subscriberMatch = pathname.match(/^\/api\/admin\/subscribers\/(\d+)$/);
    if (subscriberMatch && method === 'DELETE') {
      run('DELETE FROM subscribers WHERE id = ?', [Number(subscriberMatch[1])]);
      return sendJson(res, 200, { ok: true });
    }

    /* ---------- settings ---------- */
    if (pathname === '/api/admin/settings' && method === 'GET') {
      return sendJson(res, 200, { settings: getSiteSettings() });
    }
    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const { fields } = await parseBody(req);
      const cleaned = cleanSettingsInput(fields);
      const settings = updateSiteSettings(cleaned);
      return sendJson(res, 200, { settings });
    }

    /* ---------- global search ---------- */
    if (pathname === '/api/admin/search' && method === 'GET') {
      const q = text(url.searchParams.get('q'), 80).toLowerCase();
      if (!q) return sendJson(res, 200, { orders: [], products: [], customers: [] });
      const orders = listOrders()
        .filter((o) =>
          [o.order_number, o.email, `${o.first_name} ${o.last_name}`, o.city].join(' ').toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((o) => ({ id: o.id, order_number: o.order_number, customer: `${o.first_name} ${o.last_name}`, total: o.total }));
      const products = listProducts({ includeDraft: true })
        .filter((p) => [p.name, p.tagline, p.mood, p.for_whom].join(' ').toLowerCase().includes(q))
        .slice(0, 5)
        .map((p) => ({ id: p.id, name: p.name, image: p.cover_image, status: p.status, min_price: p.min_price }));
      const customers = getCustomers()
        .filter((c) => [c.name, c.email].join(' ').toLowerCase().includes(q))
        .slice(0, 4)
        .map((c) => ({ name: c.name, email: c.email, total_spent: c.total_spent }));
      return sendJson(res, 200, { orders, products, customers });
    }

    return false;
  } catch (error) {
    if (error instanceof ApiError || error.statusCode) {
      return sendJson(res, error.statusCode || 400, { error: error.message || 'Request failed.' });
    }
    console.error('[admin-api]', error);
    return sendJson(res, 500, { error: 'Something went wrong on the server. Please try again.' });
  }
}

module.exports = { handleAdminApi, getCustomers };
