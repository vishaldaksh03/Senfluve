'use strict';

const { all, get, getSetting } = require('./db');
const { parseCookies, serializeCookie, appendCookies } = require('./http');
const { signJson, unsignJson } = require('./signing');
const { clamp } = require('./util');

const CART_COOKIE = 'senfluve_cart';
const MAX_QTY_PER_LINE = 10;
const CART_MAX_AGE = 60 * 60 * 24 * 30;

function getCartSettings() {
  const shippingFee = Math.max(0, Number.parseInt(getSetting('shipping_fee', '49'), 10) || 0);
  const threshold = Math.max(0, Number.parseInt(getSetting('free_shipping_threshold', '699'), 10) || 0);
  return { shippingFee, threshold };
}

function readItems(req) {
  const cookies = parseCookies(req);
  const decoded = cookies[CART_COOKIE] ? unsignJson(cookies[CART_COOKIE]) : null;
  if (!Array.isArray(decoded)) return [];
  const merged = new Map();
  for (const item of decoded) {
    const variantId = Number(item && (item.v ?? item.variant_id));
    const qty = Number(item && (item.q ?? item.quantity));
    if (!Number.isInteger(variantId) || variantId <= 0) continue;
    if (!Number.isFinite(qty) || qty <= 0) continue;
    merged.set(variantId, (merged.get(variantId) || 0) + Math.floor(qty));
  }
  return [...merged.entries()].map(([v, q]) => ({ v, q }));
}

function writeItems(res, items) {
  const clean = items
    .map((i) => ({ v: Number(i.v), q: Math.floor(Number(i.q)) }))
    .filter((i) => Number.isInteger(i.v) && i.v > 0 && i.q > 0);
  appendCookies(res, [
    serializeCookie(CART_COOKIE, clean.length ? signJson(clean) : '', {
      httpOnly: true,
      maxAge: clean.length ? CART_MAX_AGE : 0,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    }),
  ]);
  return clean;
}

function clearCart(res) {
  appendCookies(res, [
    serializeCookie(CART_COOKIE, '', {
      httpOnly: true,
      maxAge: 0,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    }),
  ]);
}

function hydrateItems(rawItems) {
  const output = [];
  for (const raw of rawItems) {
    const variantId = Number(raw.v ?? raw.variant_id ?? raw.variantId);
    const qty = Math.floor(Number(raw.q ?? raw.quantity ?? 1));
    if (!Number.isInteger(variantId) || variantId <= 0 || !Number.isFinite(qty) || qty <= 0) continue;
    const row = get(
      `SELECT v.id AS variant_id, v.product_id, v.label, v.ml, v.price, v.stock, v.sku,
              p.slug, p.name, p.bottle_color, p.image AS product_image, p.type AS product_type, p.status
         FROM variants v JOIN products p ON p.id = v.product_id
        WHERE v.id = ?`,
      [variantId]
    );
    if (!row || row.status !== 'active' || row.stock <= 0) continue;
    const quantity = clamp(qty, 1, Math.min(MAX_QTY_PER_LINE, row.stock));
    const existing = output.find((i) => i.variant_id === variantId);
    if (existing) {
      existing.quantity = clamp(existing.quantity + quantity, 1, Math.min(MAX_QTY_PER_LINE, row.stock));
      existing.line_total = existing.quantity * existing.unit_price;
      continue;
    }
    const image = row.product_image || `/media/bottle/${row.slug}.svg?view=1`;
    output.push({
      variant_id: row.variant_id,
      product_id: row.product_id,
      slug: row.slug,
      name: row.name,
      variant_label: row.label,
      ml: row.ml,
      sku: row.sku,
      unit_price: row.price,
      quantity,
      stock: row.stock,
      line_total: row.price * quantity,
      bottle_color: row.bottle_color,
      image,
      product_type: row.product_type,
    });
  }
  return output;
}

function summarize(items) {
  const { shippingFee, threshold } = getCartSettings();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
  const freeShippingRemaining = threshold > 0 ? Math.max(0, threshold - subtotal) : 0;
  const qualifies = count === 0 ? false : threshold <= 0 || subtotal >= threshold;
  const shipping = count === 0 ? 0 : qualifies ? 0 : shippingFee;
  return {
    items,
    count,
    subtotal,
    shipping,
    total: subtotal + shipping,
    shipping_fee: shippingFee,
    free_shipping_threshold: threshold,
    free_shipping_remaining: freeShippingRemaining,
    qualifies_free_shipping: qualifies,
  };
}

function buildCart(rawItems) {
  return summarize(hydrateItems(rawItems));
}

function getCart(req) {
  return buildCart(readItems(req));
}

function normalizeVariant(variantId) {
  const id = Number(variantId);
  if (!Number.isInteger(id) || id <= 0) {
    throw Object.assign(new Error('Please choose a valid size.'), { statusCode: 400 });
  }
  const row = get(
    `SELECT v.*, p.status, p.name AS product_name FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`,
    [id]
  );
  if (!row || row.status !== 'active') {
    throw Object.assign(new Error('That product is no longer available.'), { statusCode: 404 });
  }
  return row;
}

function addItem(req, res, variantId, quantity = 1) {
  const variant = normalizeVariant(variantId);
  if (variant.stock <= 0) {
    throw Object.assign(new Error(`${variant.product_name} (${variant.label}) is sold out.`), {
      statusCode: 409,
      code: 'OUT_OF_STOCK',
    });
  }
  const items = readItems(req);
  const existing = items.find((i) => i.v === variant.id);
  const requested = Math.max(1, Math.floor(Number(quantity) || 1));
  const maxQty = Math.min(MAX_QTY_PER_LINE, variant.stock);
  const nextQty = Math.min(maxQty, (existing ? existing.q : 0) + requested);
  if (existing) existing.q = nextQty;
  else items.push({ v: variant.id, q: nextQty });
  writeItems(res, items);
  return buildCart(items);
}

function setItemQuantity(req, res, variantId, quantity) {
  const id = Number(variantId);
  const qty = Math.floor(Number(quantity));
  if (!Number.isInteger(id) || id <= 0) {
    throw Object.assign(new Error('Invalid cart item.'), { statusCode: 400 });
  }
  let items = readItems(req);
  if (!Number.isFinite(qty) || qty <= 0) {
    items = items.filter((i) => i.v !== id);
  } else {
    const variant = normalizeVariant(id);
    const item = items.find((i) => i.v === id);
    if (!item) throw Object.assign(new Error('That item is not in your bag.'), { statusCode: 404 });
    item.q = clamp(qty, 1, Math.min(MAX_QTY_PER_LINE, variant.stock));
  }
  writeItems(res, items);
  return buildCart(items);
}

function removeItem(req, res, variantId) {
  const id = Number(variantId);
  const items = readItems(req).filter((i) => i.v !== id);
  writeItems(res, items);
  return buildCart(items);
}

function replaceCart(res, items) {
  writeItems(res, items);
}

module.exports = {
  CART_COOKIE,
  getCartSettings,
  getCart,
  buildCart,
  readItems,
  addItem,
  setItemQuantity,
  removeItem,
  replaceCart,
  clearCart,
  MAX_QTY_PER_LINE,
};
