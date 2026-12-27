'use strict';

const { all, get, run, transaction } = require('./db');
const { nowIso, clamp } = require('./util');
const { getCartSettings } = require('./cart');
const signing = require('./signing');
const { parseCookies, serializeCookie, appendCookies } = require('./http');

const PAYMENT_STATUSES = ['pending', 'paid', 'refunded'];
const FULFILLMENT_STATUSES = ['unfulfilled', 'fulfilled', 'cancelled'];
const PAYMENT_LABELS = { cod: 'Cash on Delivery', upi: 'UPI' };
const ORDER_ACCESS_COOKIE = 'senfluve_order_access';
const ORDER_ACCESS_HOURS = 24;

function nextOrderNumber(database = null) {
  const query = `SELECT seq FROM sqlite_sequence WHERE name = 'orders'`;
  const row = database ? database.prepare(query).get() : get(query);
  const nextId = (row && Number(row.seq) ? Number(row.seq) : 0) + 1;
  return `SF-${1000 + nextId}`;
}

function createOrder(input, options = {}) {
  const { decrementStock = true, createdAt = null, paymentStatus = 'pending', events = [] } = options;
  const items = input.items || [];
  if (!items.length) throw Object.assign(new Error('Your bag is empty.'), { statusCode: 400 });
  const { shippingFee, threshold } = getCartSettings();
  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const shipping = input.shippingOverride != null
    ? Number(input.shippingOverride)
    : threshold > 0 && subtotal < threshold
      ? shippingFee
      : 0;
  const total = subtotal + shipping;
  const createdAtValue = createdAt || nowIso();
  const paymentMethod = input.payment_method === 'upi' ? 'upi' : 'cod';

  return transaction((database) => {
    if (decrementStock) {
      for (const item of items) {
        const variant = database.prepare('SELECT id, stock, label FROM variants WHERE id = ?').get(item.variant_id);
        if (!variant || variant.stock < item.quantity) {
          throw Object.assign(new Error(`${item.name} (${item.variant_label || variant?.label || 'selected size'}) does not have enough stock.`), {
            statusCode: 409,
            code: 'INSUFFICIENT_STOCK',
          });
        }
      }
    }

    const orderNumber = nextOrderNumber(database);
    const orderResult = database
      .prepare(
        `INSERT INTO orders
          (order_number, user_id, email, phone, first_name, last_name, address1, address2, city, state, pincode, country,
           notes, subtotal, shipping, total, payment_method, payment_status, fulfillment_status, tracking_number, admin_note,
           created_at, updated_at, fulfilled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unfulfilled', '', '', ?, ?, ?)`
      )
      .run(
        orderNumber,
        input.user_id || null,
        input.email,
        input.phone,
        input.first_name,
        input.last_name,
        input.address1,
        input.address2 || '',
        input.city,
        input.state,
        input.pincode,
        input.country || 'India',
        input.notes || '',
        subtotal,
        shipping,
        total,
        paymentMethod,
        PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : 'pending',
        createdAtValue,
        createdAtValue,
        null
      );
    const orderId = Number(orderResult.lastInsertRowid);

    const insertItem = database.prepare(
      `INSERT INTO order_items
        (order_id, product_id, variant_id, name, slug, label, ml, unit_price, quantity, line_total, bottle_color, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of items) {
      insertItem.run(
        orderId,
        item.product_id || null,
        item.variant_id || null,
        item.name,
        item.slug || '',
        item.variant_label || item.label || '',
        item.ml ?? null,
        item.unit_price,
        item.quantity,
        item.unit_price * item.quantity,
        item.bottle_color || '#C9A96E',
        item.image || ''
      );
      if (decrementStock && item.variant_id) {
        database.prepare('UPDATE variants SET stock = MAX(stock - ?, 0) WHERE id = ?').run(item.quantity, item.variant_id);
      }
    }

    const insertEvent = database.prepare('INSERT INTO order_events (order_id, type, message, created_at) VALUES (?, ?, ?, ?)');
    insertEvent.run(
      orderId,
      'placed',
      `Order placed with ${PAYMENT_LABELS[paymentMethod] || 'Cash on Delivery'}`,
      createdAtValue
    );
    for (const event of events) {
      insertEvent.run(orderId, event.type || 'note', event.message, event.created_at || createdAtValue);
    }
    return orderId;
  });
}

function getOrderItems(orderId) {
  return all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [orderId]);
}

function getOrderEvents(orderId) {
  return all('SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC', [orderId]);
}

function getOrderById(id) {
  const order = get('SELECT * FROM orders WHERE id = ?', [Number(id)]);
  if (!order) return null;
  order.items = getOrderItems(order.id);
  order.events = getOrderEvents(order.id);
  return order;
}

function getOrderByNumber(orderNumber) {
  const row = get('SELECT id FROM orders WHERE order_number = ? COLLATE NOCASE', [String(orderNumber || '').trim()]);
  return row ? getOrderById(row.id) : null;
}

function listOrders({ limit = 0 } = {}) {
  let sql = `SELECT o.*,
      (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS line_count,
      (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
      (SELECT GROUP_CONCAT(oi.name || ' · ' || oi.label, ', ') FROM order_items oi WHERE oi.order_id = o.id) AS items_summary
    FROM orders o ORDER BY o.created_at DESC, o.id DESC`;
  if (limit > 0) sql += ` LIMIT ${Number(limit)}`;
  return all(sql);
}

function listOrdersForUser(user) {
  return all(
    `SELECT o.*, (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o WHERE o.user_id = ? OR lower(o.email) = lower(?) ORDER BY o.created_at DESC, o.id DESC`,
    [user.id, user.email]
  );
}

function updateOrder(id, patch, actorName = 'Admin') {
  return transaction((database) => {
    const order = database.prepare('SELECT * FROM orders WHERE id = ?').get(Number(id));
    if (!order) throw Object.assign(new Error('Order not found.'), { statusCode: 404 });

    const updates = [];
    const params = [];
    const events = [];
    const now = nowIso();

    if (patch.payment_status !== undefined && patch.payment_status !== order.payment_status) {
      if (!PAYMENT_STATUSES.includes(patch.payment_status)) {
        throw Object.assign(new Error('Invalid payment status.'), { statusCode: 400 });
      }
      updates.push('payment_status = ?');
      params.push(patch.payment_status);
      const label = { paid: 'Order marked as paid', pending: 'Payment marked as pending', refunded: 'Payment marked as refunded' }[patch.payment_status];
      events.push(['payment', label]);
    }

    if (patch.fulfillment_status !== undefined && patch.fulfillment_status !== order.fulfillment_status) {
      if (!FULFILLMENT_STATUSES.includes(patch.fulfillment_status)) {
        throw Object.assign(new Error('Invalid fulfillment status.'), { statusCode: 400 });
      }
      updates.push('fulfillment_status = ?');
      params.push(patch.fulfillment_status);

      if (patch.fulfillment_status === 'cancelled' && order.fulfillment_status !== 'cancelled') {
        const items = database.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?').all(order.id);
        for (const item of items) {
          if (item.variant_id) {
            database.prepare('UPDATE variants SET stock = stock + ? WHERE id = ?').run(item.quantity, item.variant_id);
          }
        }
        events.push(['cancelled', `Order cancelled by ${actorName} · stock restored`]);
      } else if (order.fulfillment_status === 'cancelled' && patch.fulfillment_status !== 'cancelled') {
        const items = database.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?').all(order.id);
        for (const item of items) {
          if (item.variant_id) {
            database.prepare('UPDATE variants SET stock = MAX(stock - ?, 0) WHERE id = ?').run(item.quantity, item.variant_id);
          }
        }
        events.push(['reopened', `Order reopened by ${actorName}`]);
      }

      if (patch.fulfillment_status === 'fulfilled') {
        updates.push('fulfilled_at = ?');
        params.push(now);
        events.push(['fulfilled', `Order fulfilled by ${actorName}`]);
      } else if (order.fulfillment_status === 'fulfilled') {
        updates.push('fulfilled_at = NULL');
      }
    }

    if (patch.tracking_number !== undefined) {
      const tracking = String(patch.tracking_number || '').trim().slice(0, 120);
      if (tracking !== order.tracking_number) {
        updates.push('tracking_number = ?');
        params.push(tracking);
        events.push(['tracking', tracking ? `Tracking number added: ${tracking}` : 'Tracking number removed']);
      }
    }

    if (patch.admin_note !== undefined) {
      const note = String(patch.admin_note || '').trim().slice(0, 2000);
      if (note !== order.admin_note) {
        updates.push('admin_note = ?');
        params.push(note);
        events.push(['note', `Internal note updated by ${actorName}`]);
      }
    }

    if (updates.length) {
      updates.push('updated_at = ?');
      params.push(now, order.id);
      database.prepare(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`).run(...params);
      const insertEvent = database.prepare('INSERT INTO order_events (order_id, type, message, created_at) VALUES (?, ?, ?, ?)');
      for (const [type, message] of events) insertEvent.run(order.id, type, message, now);
    }
    return order.id;
  });
}

function dayKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSale(order) {
  return order.fulfillment_status !== 'cancelled' && order.payment_status !== 'refunded';
}

function pctChange(current, previous) {
  if (!previous) return current ? null : 0;
  return ((current - previous) / previous) * 100;
}

function getOverview(daysInput = 30) {
  const days = [7, 30, 90].includes(Number(daysInput)) ? Number(daysInput) : 30;
  const now = new Date();
  const periodStart = startOfDay(new Date(now.getTime() - (days - 1) * 86400000));
  const prevStart = startOfDay(new Date(periodStart.getTime() - days * 86400000));
  const startIso = periodStart.toISOString();
  const prevStartIso = prevStart.toISOString();

  const currentOrders = all('SELECT * FROM orders WHERE created_at >= ? ORDER BY created_at ASC', [startIso]);
  const previousOrders = all('SELECT * FROM orders WHERE created_at >= ? AND created_at < ?', [prevStartIso, startIso]);

  const currentValid = currentOrders.filter(isSale);
  const previousValid = previousOrders.filter(isSale);
  const sales = currentValid.reduce((sum, o) => sum + o.total, 0);
  const prevSales = previousValid.reduce((sum, o) => sum + o.total, 0);
  const ordersCount = currentOrders.length;
  const prevOrdersCount = previousOrders.length;
  const validOrderCount = currentValid.length;
  const prevValidCount = previousValid.length;
  const aov = validOrderCount ? Math.round(sales / validOrderCount) : 0;
  const prevAov = prevValidCount ? Math.round(prevSales / prevValidCount) : 0;

  const series = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(periodStart.getTime() + i * 86400000);
    const key = dayKey(d);
    const dayOrders = currentValid.filter((o) => dayKey(o.created_at) === key);
    series.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      sales: dayOrders.reduce((sum, o) => sum + o.total, 0),
      orders: dayOrders.length,
    });
  }

  const customerCounts = new Map();
  for (const order of currentValid) {
    const key = order.email.toLowerCase();
    customerCounts.set(key, (customerCounts.get(key) || 0) + 1);
  }
  const customers = customerCounts.size;
  const repeatCustomers = [...customerCounts.values()].filter((n) => n > 1).length;
  const returningRate = customers ? Math.round((repeatCustomers / customers) * 1000) / 10 : 0;
  const newCustomers = customers - repeatCustomers;

  const topRows = all(
    `SELECT oi.product_id, oi.name, oi.slug, oi.bottle_color, oi.image,
            SUM(oi.quantity) AS units, SUM(oi.line_total) AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.created_at >= ? AND o.fulfillment_status != 'cancelled' AND o.payment_status != 'refunded'
      GROUP BY oi.product_id, oi.name
      ORDER BY revenue DESC, units DESC
      LIMIT 5`,
    [startIso]
  );
  const topProducts = topRows.map((row) => ({
    ...row,
    units: Number(row.units),
    revenue: Number(row.revenue),
    image: row.image || (row.slug ? `/media/bottle/${row.slug}.svg?view=1` : ''),
  }));

  const paymentCounts = { paid: 0, pending: 0, refunded: 0 };
  const fulfillmentCounts = { fulfilled: 0, unfulfilled: 0, cancelled: 0 };
  for (const order of currentOrders) {
    if (order.payment_status in paymentCounts) paymentCounts[order.payment_status] += 1;
    if (order.fulfillment_status in fulfillmentCounts) fulfillmentCounts[order.fulfillment_status] += 1;
  }

  const totalProducts = get("SELECT COUNT(*) AS n FROM products")?.n || 0;
  const activeProducts = get("SELECT COUNT(*) AS n FROM products WHERE status = 'active'")?.n || 0;
  const lowStock = all(
    `SELECT v.id, v.product_id, v.label, v.stock, v.price, p.name, p.slug
       FROM variants v JOIN products p ON p.id = v.product_id
      WHERE p.status = 'active' AND v.stock <= 8 ORDER BY v.stock ASC, p.id ASC LIMIT 6`
  );

  const { threshold, shippingFee } = getCartSettings();

  return {
    range: days,
    generated_at: now.toISOString(),
    metrics: {
      sales,
      sales_change: pctChange(sales, prevSales),
      orders: ordersCount,
      orders_change: pctChange(ordersCount, prevOrdersCount),
      aov,
      aov_change: pctChange(aov, prevAov),
      returning_rate: returningRate,
      customers,
      new_customers: newCustomers,
      repeat_customers: repeatCustomers,
    },
    series,
    payment_counts: paymentCounts,
    fulfillment_counts: fulfillmentCounts,
    top_products: topProducts,
    recent_orders: listOrders({ limit: 5 }),
    low_stock: lowStock,
    products: { total: totalProducts, active: activeProducts },
    store: { threshold, shipping_fee: shippingFee },
  };
}

function setOrderAccess(res, orderId) {
  const token = signing.signJson({ oid: Number(orderId), exp: Date.now() + ORDER_ACCESS_HOURS * 60 * 60 * 1000 });
  appendCookies(res, [
    serializeCookie(ORDER_ACCESS_COOKIE, token, {
      httpOnly: true,
      maxAge: ORDER_ACCESS_HOURS * 60 * 60,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    }),
  ]);
}

function hasOrderAccess(req, order, user) {
  if (!order) return false;
  if (user && (user.role === 'admin' || order.user_id === user.id || String(order.email).toLowerCase() === String(user.email).toLowerCase())) {
    return true;
  }
  const cookies = parseCookies(req);
  const token = cookies[ORDER_ACCESS_COOKIE];
  if (!token) return false;
  const payload = signing.unsignJson(token);
  return Boolean(payload && Number(payload.oid) === Number(order.id) && Number(payload.exp) > Date.now());
}

function labelPaymentMethod(method) {
  return PAYMENT_LABELS[method] || 'Cash on Delivery';
}

module.exports = {
  PAYMENT_STATUSES,
  FULFILLMENT_STATUSES,
  PAYMENT_LABELS,
  nextOrderNumber,
  createOrder,
  getOrderById,
  getOrderByNumber,
  listOrders,
  listOrdersForUser,
  updateOrder,
  getOverview,
  setOrderAccess,
  hasOrderAccess,
  labelPaymentMethod,
  isSale,
};
