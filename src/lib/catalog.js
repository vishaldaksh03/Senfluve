'use strict';

const { all, get, run } = require('./db');
const { safeJsonParse, nowIso } = require('./util');

const MOODS = ['Fresh', 'Woody', 'Floral', 'Warm'];
const FOR_WHOM = ['Men', 'Women', 'Unisex'];

function generateSku(slug, index) {
  return `SF-${slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}-${index + 1}`;
}

function hydrateProduct(row, { withVariants = true, withRating = true } = {}) {
  if (!row) return null;
  const product = {
    ...row,
    is_bestseller: Boolean(row.is_bestseller),
    is_discovery_set: Boolean(row.is_discovery_set),
    gallery: safeJsonParse(row.gallery, []),
  };
  if (withVariants) {
    product.variants = all('SELECT * FROM variants WHERE product_id = ? ORDER BY position, id', [product.id]);
    const prices = product.variants.map((v) => v.price);
    product.min_price = prices.length ? Math.min(...prices) : 0;
    product.max_price = prices.length ? Math.max(...prices) : 0;
    product.total_stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
    product.in_stock = product.variants.some((v) => v.stock > 0);
  }
  if (withRating) {
    const rating = ratingFor(product.id);
    product.rating = rating.average;
    product.review_count = rating.count;
  }
  product.images = galleryFor(product);
  product.cover_image = product.images[0];
  return product;
}

function galleryFor(product) {
  const views = [1, 2, 3].map((view) => `/media/bottle/${product.slug}.svg?view=${view}`);
  if (Array.isArray(product.gallery) && product.gallery.length) return product.gallery.slice(0, 6);
  if (product.image) {
    if (product.type === 'set') return [product.image];
    return [product.image, views[1], views[2]];
  }
  return views;
}

function ratingFor(productId) {
  const row = get(
    "SELECT COALESCE(AVG(rating), 0) AS average, COUNT(*) AS count FROM reviews WHERE product_id = ? AND status = 'published'",
    [productId]
  );
  return { average: row ? Number(row.average) : 0, count: row ? row.count : 0 };
}

function getProductBySlug(slug, { includeDraft = false } = {}) {
  const row = get('SELECT * FROM products WHERE slug = ?', [slug]);
  if (!row) return null;
  if (!includeDraft && row.status !== 'active') return null;
  return hydrateProduct(row);
}

function getProductById(id, options = {}) {
  const row = get('SELECT * FROM products WHERE id = ?', [id]);
  return row ? hydrateProduct(row, options) : null;
}

function getVariantById(id) {
  return get(
    `SELECT v.*, p.name AS product_name, p.slug AS product_slug, p.status AS product_status,
            p.bottle_color, p.image AS product_image, p.type AS product_type
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE v.id = ?`,
    [id]
  );
}

function listProducts(options = {}) {
  const {
    includeDraft = false,
    status = includeDraft ? null : 'active',
    mood = '',
    forWhom = '',
    q = '',
    sort = 'featured',
    limit = 0,
    excludeId = 0,
    type = '',
  } = options;

  let rows = all('SELECT * FROM products ORDER BY id ASC');
  if (status) rows = rows.filter((r) => r.status === status);
  if (mood) rows = rows.filter((r) => r.mood === mood);
  if (forWhom) rows = rows.filter((r) => r.for_whom === forWhom);
  if (type) rows = rows.filter((r) => r.type === type);
  if (excludeId) rows = rows.filter((r) => r.id !== Number(excludeId));
  if (q) {
    const needle = String(q).trim().toLowerCase();
    rows = rows.filter((r) =>
      [r.name, r.tagline, r.description, r.mood, r.top_notes, r.heart_notes, r.base_notes, r.for_whom]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  }

  let products = rows.map((row) => hydrateProduct(row));
  const sorters = {
    featured: (a, b) => Number(b.is_bestseller) - Number(a.is_bestseller) || a.id - b.id,
    'price-asc': (a, b) => a.min_price - b.min_price || a.id - b.id,
    'price-desc': (a, b) => b.max_price - a.max_price || a.id - b.id,
    name: (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }),
    newest: (a, b) => b.id - a.id,
  };
  products.sort(sorters[sort] || sorters.featured);
  if (limit > 0) products = products.slice(0, limit);
  return products;
}

function getBestsellers(limit = 4) {
  const allActive = listProducts({ sort: 'featured' });
  const perfumes = allActive.filter((p) => p.type === 'perfume');
  const best = perfumes.filter((p) => p.is_bestseller);
  for (const product of perfumes) {
    if (best.length >= limit) break;
    if (!best.includes(product)) best.push(product);
  }
  return best.slice(0, limit);
}

function getDiscoverySet() {
  const row = get('SELECT * FROM products WHERE is_discovery_set = 1 AND status = ? ORDER BY id LIMIT 1', ['active']);
  return row ? hydrateProduct(row) : null;
}

function getRelated(product, limit = 4) {
  const active = listProducts({ excludeId: product.id, sort: 'featured' });
  if (product.type === 'set') {
    return active.filter((p) => p.type === 'perfume').slice(0, limit);
  }
  const scored = active
    .filter((p) => p.type === 'perfume')
    .map((p) => {
      let score = 0;
      if (p.mood && p.mood === product.mood) score += 4;
      if (p.for_whom === product.for_whom) score += 2;
      if (p.is_bestseller) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || a.p.id - b.p.id);
  return scored.slice(0, limit).map((s) => s.p);
}

function getPublishedReviews({ featuredOnly = false, limit = 0, productId = 0 } = {}) {
  let sql = `SELECT r.*, p.name AS product_name, p.slug AS product_slug, p.bottle_color AS bottle_color
               FROM reviews r LEFT JOIN products p ON p.id = r.product_id
              WHERE r.status = 'published'`;
  const params = [];
  if (featuredOnly) sql += ' AND r.featured = 1';
  if (productId) {
    sql += ' AND r.product_id = ?';
    params.push(productId);
  }
  sql += ' ORDER BY r.featured DESC, r.created_at DESC, r.id DESC';
  if (limit > 0) sql += ' LIMIT ' + Number(limit);
  return all(sql, params);
}

function getAllReviews() {
  return all(`SELECT r.*, p.name AS product_name, p.slug AS product_slug
                FROM reviews r LEFT JOIN products p ON p.id = r.product_id
               ORDER BY r.created_at DESC, r.id DESC`);
}

function getPriceRange(products) {
  if (!products.length) return '';
  const min = Math.min(...products.map((p) => p.min_price));
  const max = Math.max(...products.map((p) => p.max_price));
  return min === max ? `₹${min}` : `₹${min}–₹${max}`;
}

function createProduct(data) {
  const now = nowIso();
  const slug = uniqueSlug(data.slug || data.name);
  const result = run(
    `INSERT INTO products
      (slug, name, tagline, description, type, mood, for_whom, top_notes, heart_notes, base_notes,
       longevity, bottle_color, badge, image, gallery, status, is_bestseller, is_discovery_set, how_to_wear, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      data.name,
      data.tagline || '',
      data.description || '',
      data.type || 'perfume',
      data.mood || '',
      data.for_whom || 'Unisex',
      data.top_notes || '',
      data.heart_notes || '',
      data.base_notes || '',
      data.longevity || '',
      data.bottle_color || '#C9A96E',
      data.badge || '',
      data.image || '',
      JSON.stringify(data.gallery || []),
      data.status === 'draft' ? 'draft' : 'active',
      data.is_bestseller ? 1 : 0,
      data.is_discovery_set ? 1 : 0,
      data.how_to_wear || '',
      now,
      now,
    ]
  );
  const productId = Number(result.lastInsertRowid);
  const variants = Array.isArray(data.variants) && data.variants.length ? data.variants : [];
  variants.forEach((variant, index) => {
    run(
      'INSERT INTO variants (product_id, label, ml, price, stock, sku, position) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        productId,
        variant.label,
        variant.ml === '' || variant.ml == null ? null : Number(variant.ml),
        Math.max(0, Math.round(Number(variant.price) || 0)),
        Math.max(0, Math.round(Number(variant.stock) || 0)),
        variant.sku || generateSku(slug, index),
        index,
      ]
    );
  });
  return getProductById(productId, { withRating: false });
}

function uniqueSlug(base, excludeId = 0) {
  const root = require('./util').slugify(base);
  let candidate = root;
  let n = 2;
  while (true) {
    const row = get('SELECT id FROM products WHERE slug = ? AND id != ?', [candidate, excludeId]);
    if (!row) return candidate;
    candidate = `${root}-${n++}`;
  }
}

function updateProduct(id, data) {
  const existing = get('SELECT * FROM products WHERE id = ?', [id]);
  if (!existing) return null;
  const slug = uniqueSlug(data.slug || data.name || existing.name, Number(id));
  run(
    `UPDATE products SET
       slug = ?, name = ?, tagline = ?, description = ?, type = ?, mood = ?, for_whom = ?,
       top_notes = ?, heart_notes = ?, base_notes = ?, longevity = ?, bottle_color = ?, badge = ?,
       image = ?, gallery = ?, status = ?, is_bestseller = ?, is_discovery_set = ?, how_to_wear = ?, updated_at = ?
     WHERE id = ?`,
    [
      slug,
      data.name,
      data.tagline || '',
      data.description || '',
      data.type || 'perfume',
      data.mood || '',
      data.for_whom || 'Unisex',
      data.top_notes || '',
      data.heart_notes || '',
      data.base_notes || '',
      data.longevity || '',
      data.bottle_color || '#C9A96E',
      data.badge || '',
      data.image || '',
      JSON.stringify(data.gallery || []),
      data.status === 'draft' ? 'draft' : 'active',
      data.is_bestseller ? 1 : 0,
      data.is_discovery_set ? 1 : 0,
      data.how_to_wear || '',
      nowIso(),
      Number(id),
    ]
  );

  const variants = Array.isArray(data.variants) ? data.variants : [];
  const existingVariants = all('SELECT id FROM variants WHERE product_id = ?', [id]);
  const keepIds = new Set(variants.map((v) => Number(v.id)).filter(Boolean));
  for (const old of existingVariants) {
    if (!keepIds.has(Number(old.id))) run('DELETE FROM variants WHERE id = ? AND product_id = ?', [old.id, id]);
  }
  variants.forEach((variant, index) => {
    const values = [
      variant.label,
      variant.ml === '' || variant.ml == null ? null : Number(variant.ml),
      Math.max(0, Math.round(Number(variant.price) || 0)),
      Math.max(0, Math.round(Number(variant.stock) || 0)),
      variant.sku || generateSku(slug, index),
      index,
    ];
    if (variant.id) {
      const owned = get('SELECT id FROM variants WHERE id = ? AND product_id = ?', [variant.id, id]);
      if (owned) {
        run(
          'UPDATE variants SET label = ?, ml = ?, price = ?, stock = ?, sku = ?, position = ? WHERE id = ?',
          [...values, variant.id]
        );
        return;
      }
    }
    run(
      'INSERT INTO variants (product_id, label, ml, price, stock, sku, position) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, values[0], values[1], values[2], values[3], values[4], values[5]]
    );
  });
  return getProductById(id, { withRating: false });
}

function deleteProduct(id) {
  run('DELETE FROM products WHERE id = ?', [id]);
}

module.exports = {
  MOODS,
  FOR_WHOM,
  hydrateProduct,
  getProductBySlug,
  getProductById,
  getVariantById,
  listProducts,
  getBestsellers,
  getDiscoverySet,
  getRelated,
  getPublishedReviews,
  getAllReviews,
  getPriceRange,
  createProduct,
  updateProduct,
  deleteProduct,
  ratingFor,
  generateSku,
  galleryFor,
};
