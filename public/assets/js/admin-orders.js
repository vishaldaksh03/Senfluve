/* Senfluve Admin — orders list and order detail */
(function () {
  'use strict';
  const Admin = window.Admin;
  const { $, $$, escapeHtml, fmtINR, fmtDateTime, timeAgo, initials } = Admin.utils;
  const { icon, paymentBadge, fulfillmentBadge, pageHead, emptyState, avatar, confirm, openModal, toast, api } = Admin;

  const STATUS_TABS = [
    { key: 'all', label: 'All' },
    { key: 'unfulfilled', label: 'Unfulfilled' },
    { key: 'fulfilled', label: 'Fulfilled' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'pending', label: 'Unpaid' },
    { key: 'paid', label: 'Paid' },
    { key: 'refunded', label: 'Refunded' },
  ];
  const STATUS_FILTERS = {
    all: () => true,
    unfulfilled: (o) => o.fulfillment_status === 'unfulfilled',
    fulfilled: (o) => o.fulfillment_status === 'fulfilled',
    cancelled: (o) => o.fulfillment_status === 'cancelled',
    pending: (o) => o.payment_status === 'pending',
    paid: (o) => o.payment_status === 'paid',
    refunded: (o) => o.payment_status === 'refunded',
  };
  const TAB_EMPTY = {
    all: ['No orders yet', 'Orders placed on the storefront will appear here.'],
    unfulfilled: ['Nothing to fulfil', 'Every order in this view has been packed and dispatched.'],
    fulfilled: ['No fulfilled orders yet', 'Mark an order as fulfilled once it has been handed to the courier.'],
    cancelled: ['No cancelled orders', 'Cancelled orders and their restored stock will show up here.'],
    pending: ['No unpaid orders', 'Every order in this view has been paid or refunded.'],
    paid: ['No paid orders yet', 'Payments marked as received will appear here.'],
    refunded: ['No refunded orders', 'Orders marked as refunded will appear here.'],
  };

  function countFor(counts, key) {
    if (key === 'pending') return counts.unpaid || 0;
    return counts[key] || 0;
  }

  async function ordersList(main, route, token) {
    const status = STATUS_FILTERS[route.query.status] ? route.query.status : 'all';
    const data = await api('/orders');
    if (!Admin.isCurrent(token)) return;
    Admin.updateNavBadge('orders', data.counts.unfulfilled || 0, true);
    const orders = data.orders;
    const filtered = orders.filter(STATUS_FILTERS[status]);
    const tabLabel = STATUS_TABS.find((t) => t.key === status).label;

    const rows = filtered.map((o) => {
      const search = [o.order_number, o.first_name, o.last_name, o.email, o.city, o.state, o.phone].join(' ').toLowerCase();
      return `
        <tr class="is-clickable" data-order-row data-href="#/orders/${o.id}" data-search="${escapeHtml(search)}">
          <td><a class="link" href="#/orders/${o.id}">${escapeHtml(o.order_number)}</a><span class="cell-sub">${escapeHtml(fmtDateTime(o.created_at))}</span></td>
          <td><span class="cell-main">${escapeHtml(o.first_name + ' ' + o.last_name)}</span><span class="cell-sub">${escapeHtml(o.email)}</span></td>
          <td>${paymentBadge(o.payment_status)}</td>
          <td>${fulfillmentBadge(o.fulfillment_status)}</td>
          <td class="num">${Number(o.item_count) || 0}</td>
          <td class="num"><strong>${fmtINR(o.total)}</strong></td>
        </tr>`;
    }).join('');

    main.innerHTML = `
      ${pageHead({
        title: 'Orders',
        subtitle: 'Manage payment, fulfilment and tracking for every order placed on the storefront.',
        actions: `<button type="button" class="btn btn-secondary" data-refresh>${icon('refresh', 15)} Refresh</button>`,
      })}
      <section class="card" aria-labelledby="orders-table-title">
        <h2 class="sr-only" id="orders-table-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Orders</h2>
        <div class="filter-tabs" role="tablist" aria-label="Filter orders by status">
          ${STATUS_TABS.map((tab) => {
            const active = tab.key === status;
            return `<a class="filter-tab ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" href="#/orders?status=${tab.key}">${tab.label}<span class="count-pill">${countFor(data.counts, tab.key)}</span></a>`;
          }).join('')}
        </div>
        <div class="table-toolbar">
          <div class="search-field">${icon('search', 15)}<input type="search" data-orders-search placeholder="Search ${escapeHtml(tabLabel.toLowerCase())} orders" aria-label="Search orders" autocomplete="off"></div>
          <span class="spacer"></span>
          <span class="card-sub" data-orders-toolbar-count>${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Fulfillment</th><th class="num">Items</th><th class="num">Total</th></tr></thead>
            <tbody data-orders-body>
              ${rows || `<tr><td colspan="6">${emptyState({ iconName: 'orders', title: TAB_EMPTY[status][0], text: TAB_EMPTY[status][1], action: status !== 'all' ? `<a class="btn btn-secondary btn-sm" href="#/orders">View all orders</a>` : '' })}</td></tr>`}
              <tr data-orders-nomatch hidden><td colspan="6">${emptyState({ iconName: 'search', title: 'No matching orders', text: 'Try a different order number, customer name or city.' })}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="table-foot"><span data-orders-foot>Showing ${filtered.length} of ${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}</span><span>Demo orders · currency INR</span></div>
      </section>`;

    const searchInput = $('[data-orders-search]', main);
    const noMatch = $('[data-orders-nomatch]', main);
    const foot = $('[data-orders-foot]', main);
    const toolbarCount = $('[data-orders-toolbar-count]', main);
    const rowEls = $$('[data-order-row]', main);

    function applySearch() {
      const q = searchInput.value.trim().toLowerCase();
      let shown = 0;
      rowEls.forEach((row) => {
        const match = !q || row.dataset.search.includes(q);
        row.hidden = !match;
        if (match) shown += 1;
      });
      if (filtered.length) {
        noMatch.hidden = shown !== 0;
        foot.textContent = q ? `Showing ${shown} of ${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}` : `Showing ${filtered.length} of ${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}`;
        if (toolbarCount) toolbarCount.textContent = q ? `${shown} match${shown === 1 ? '' : 'es'}` : `${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}`;
      }
    }
    if (searchInput) searchInput.addEventListener('input', applySearch);
    rowEls.forEach((row) => {
      row.addEventListener('click', (event) => {
        if (event.target.closest('a, button')) return;
        Admin.go(row.dataset.href);
      });
    });
    const refreshBtn = $('[data-refresh]', main);
    if (refreshBtn) refreshBtn.addEventListener('click', () => Admin.refresh());
  }

  /* ───────────── order detail ───────────── */
  function fullName(order) {
    return (order.first_name + ' ' + order.last_name).trim();
  }
  function methodLabel(method) {
    return method === 'upi' ? 'UPI' : 'Cash on Delivery (COD)';
  }
  function orderQty(order) {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  function bannerHtml(order) {
    const reopen = order.fulfillment_status === 'cancelled'
      ? `<button type="button" class="btn btn-secondary btn-sm" data-action="reopen">${icon('undo', 14)} Reopen order</button>`
      : '';
    if (order.fulfillment_status === 'cancelled') {
      return `<div class="alert-banner is-danger" role="status"><span class="alert-banner-icon">${icon('x', 16)}</span><div class="alert-banner-copy"><strong>This order was cancelled</strong><span>Its items have been returned to inventory. Reopen it if it was cancelled by mistake — stock will be reserved again.</span><div class="alert-banner-actions">${reopen}</div></div></div>`;
    }
    if (order.fulfillment_status === 'fulfilled') {
      return `<div class="alert-banner is-success" role="status"><span class="alert-banner-icon">${icon('check', 16)}</span><div class="alert-banner-copy"><strong>Fulfilled ${order.fulfilled_at ? escapeHtml(fmtDateTime(order.fulfilled_at)) : ''}</strong><span>${order.tracking_number ? `Tracking number <strong>${escapeHtml(order.tracking_number)}</strong> is shown to the customer on their order page.` : 'No tracking number has been added yet. Add one in the Tracking card so the customer can follow their parcel.'}</span></div></div>`;
    }
    if (order.payment_status === 'pending') {
      const cod = order.payment_method !== 'upi';
      return `<div class="alert-banner" role="status"><span class="alert-banner-icon">${icon('alert', 16)}</span><div class="alert-banner-copy"><strong>${cod ? 'Cash on Delivery — payment pending' : 'UPI payment awaiting confirmation'}</strong><span>${cod ? `This order is not fulfilled yet. Collect ${fmtINR(order.total)} on delivery and mark it as paid once received.` : 'This order is not fulfilled yet. Confirm the UPI transfer in your demo workflow, mark payment as paid, then fulfil the order.'}</span><div class="alert-banner-actions"><button type="button" class="btn btn-primary btn-sm" data-action="fulfill">${icon('check', 14)} Mark as fulfilled</button><button type="button" class="btn btn-secondary btn-sm" data-action="mark-paid">${icon('card', 14)} Mark as paid</button></div></div></div>`;
    }
    if (order.payment_status === 'paid') {
      return `<div class="alert-banner" role="status"><span class="alert-banner-icon">${icon('package', 16)}</span><div class="alert-banner-copy"><strong>Ready to fulfil</strong><span>Payment has been received (demo). Pack the order, add tracking, and mark it as fulfilled when it leaves the studio.</span><div class="alert-banner-actions"><button type="button" class="btn btn-primary btn-sm" data-action="fulfill">${icon('check', 14)} Mark as fulfilled</button></div></div></div>`;
    }
    return `<div class="alert-banner is-neutral" role="status"><span class="alert-banner-icon">${icon('info', 16)}</span><div class="alert-banner-copy"><strong>Payment refunded</strong><span>This order has been refunded (demo). You can still mark it as fulfilled or cancel it to restore stock.</span></div></div>`;
  }

  function riskNoteHtml(order) {
    const cod = order.payment_method !== 'upi';
    let cls = '';
    let text = 'No action needed on payment.';
    let iconName = 'check';
    if (order.fulfillment_status === 'cancelled') {
      iconName = 'info';
      text = 'This order is cancelled. Item details are kept for your records.';
    } else if (order.payment_status === 'refunded') {
      iconName = 'info';
      text = 'Payment was refunded. Update fulfilment separately if the order is still moving.';
    } else if (order.fulfillment_status === 'unfulfilled' && order.payment_status === 'pending' && cod) {
      cls = ' is-warn';
      iconName = 'alert';
      text = `Cash on Delivery: collect ${fmtINR(order.total)} when the order arrives, then mark it as paid.`;
    } else if (order.fulfillment_status === 'unfulfilled' && order.payment_status === 'pending') {
      cls = ' is-warn';
      iconName = 'alert';
      text = `UPI payment of ${fmtINR(order.total)} has not been confirmed yet. Fulfil only after it is received.`;
    } else if (order.fulfillment_status === 'fulfilled' && order.payment_status === 'pending') {
      cls = ' is-warn';
      iconName = 'alert';
      text = 'This order is fulfilled but still marked unpaid. If payment was collected, mark it as paid.';
    } else if (order.fulfillment_status === 'unfulfilled' && order.payment_status === 'paid') {
      text = 'Paid and awaiting fulfilment — dispatch within 1–2 business days.';
    } else if (order.fulfillment_status === 'fulfilled' && order.payment_status === 'paid') {
      text = 'Paid and fulfilled. Nothing else to do.';
    }
    return `<div class="risk-note${cls}">${icon(iconName, 15)}<span>${escapeHtml(text)}</span></div>`;
  }

  function orderDetailHtml(order) {
    const name = fullName(order);
    const qty = orderQty(order);
    const cancelled = order.fulfillment_status === 'cancelled';
    const fulfilled = order.fulfillment_status === 'fulfilled';
    const events = [...order.events].reverse();

    let headerActions = '';
    if (cancelled) headerActions += `<button type="button" class="btn btn-primary" data-action="reopen">${icon('undo', 15)} Reopen order</button>`;
    else if (fulfilled) headerActions += `<button type="button" class="btn btn-secondary" data-action="unfulfill">${icon('undo', 15)} Mark as unfulfilled</button>`;
    else headerActions += `<button type="button" class="btn btn-primary" data-action="fulfill">${icon('check', 15)} Mark as fulfilled</button>`;
    if (!cancelled && order.payment_status === 'pending') headerActions += `<button type="button" class="btn btn-success" data-action="mark-paid">${icon('card', 15)} Mark as paid</button>`;

    const itemsHtml = order.items.map((item) => `
      <div class="order-item">
        <img class="order-item-media" src="${escapeHtml(item.image || `/media/bottle/${item.slug}.svg?view=1`)}" alt="" width="52" height="64" loading="lazy">
        <div class="order-item-info">
          <strong><a href="/product/${encodeURIComponent(item.slug)}" target="_blank" rel="noopener">${escapeHtml(item.name)} ${icon('external', 12)}</a></strong>
          <small>${escapeHtml(item.label)} · ${fmtINR(item.unit_price)} each</small>
        </div>
        <div class="order-item-total">${fmtINR(item.line_total)}<small>Qty ${item.quantity}</small></div>
      </div>`).join('');

    const payOptions = ['pending', 'paid', 'refunded'].map((value) => {
      const label = value === 'pending' ? 'Unpaid (pending)' : value === 'paid' ? 'Paid' : 'Refunded';
      return `<option value="${value}" ${order.payment_status === value ? 'selected' : ''}>${label}</option>`;
    }).join('');

    return `
      <div class="order-head">
        <div>
          <a class="back-link" href="#/orders">${icon('arrow-left', 14)} Orders</a>
          <div class="order-head-title"><h1>${escapeHtml(order.order_number)}</h1>${paymentBadge(order.payment_status)}${fulfillmentBadge(order.fulfillment_status)}</div>
          <p class="order-head-meta">Order #${order.id} · Placed ${escapeHtml(fmtDateTime(order.created_at))}${order.updated_at && order.updated_at !== order.created_at ? ` · Updated ${escapeHtml(timeAgo(order.updated_at))}` : ''}</p>
        </div>
        <div class="order-head-actions">${headerActions}</div>
      </div>

      <div class="order-grid">
        <div class="order-main-col">
          ${bannerHtml(order)}

          <section class="card" aria-labelledby="order-items-title">
            <div class="card-head">
              <div><h2 class="card-title" id="order-items-title">${cancelled ? 'Items (cancelled)' : fulfilled ? 'Fulfilled items' : 'Unfulfilled items'}</h2><p class="card-sub">${order.items.length} ${order.items.length === 1 ? 'line' : 'lines'} · ${qty} ${qty === 1 ? 'item' : 'items'}</p></div>
            </div>
            <div style="margin-top:12px">${itemsHtml}</div>
            <div class="totals">
              <div class="totals-row"><span>Subtotal</span><span>${fmtINR(order.subtotal)}</span></div>
              <div class="totals-row"><span>Shipping</span><span>${order.shipping === 0 ? 'Free' : fmtINR(order.shipping)}</span></div>
              <div class="totals-row total"><span>Total</span><span>${fmtINR(order.total)}</span></div>
            </div>
            ${riskNoteHtml(order)}
          </section>

          ${order.notes ? `<section class="card" aria-labelledby="customer-note-title"><div class="card-head"><div><h2 class="card-title" id="customer-note-title">Note from customer</h2><p class="card-sub">Included with the order at checkout.</p></div></div><div class="card-body"><p class="confirm-copy" style="white-space:pre-wrap">${escapeHtml(order.notes)}</p></div></section>` : ''}

          <section class="card" aria-labelledby="timeline-title">
            <div class="card-head">
              <div><h2 class="card-title" id="timeline-title">Timeline</h2><p class="card-sub">Every status change and note on this order.</p></div>
              <span class="badge badge-neutral badge-plain">${events.length} ${events.length === 1 ? 'event' : 'events'}</span>
            </div>
            <ul class="timeline" style="margin-top:10px">
              ${events.map((event) => `<li class="timeline-item"><span class="timeline-dot" aria-hidden="true"></span><div class="timeline-body"><strong>${escapeHtml(event.message)}</strong><small>${escapeHtml(fmtDateTime(event.created_at))}</small></div></li>`).join('')}
            </ul>
          </section>
        </div>

        <div class="order-side-col">
          <section class="card" aria-labelledby="order-customer-title">
            <div class="card-head">
              <h2 class="card-title" id="order-customer-title">Customer</h2>
              <a class="link" href="#/customers?open=${encodeURIComponent(order.email)}">View profile</a>
            </div>
            <div class="customer-card">
              <div class="customer-line">${avatar(name, 'avatar-lg')}<span class="row-main"><strong>${escapeHtml(name)}</strong><small>${order.user_id ? 'Registered customer account' : 'Guest checkout'}</small></span></div>
              <div class="customer-links">
                <a href="mailto:${escapeHtml(order.email)}">${icon('mail', 14)} ${escapeHtml(order.email)}</a>
                <a href="tel:${escapeHtml(order.phone)}">${icon('phone', 14)} ${escapeHtml(order.phone)}</a>
              </div>
              <hr class="divider" style="margin:0">
              <div>
                <div class="field-label" style="margin-bottom:5px">Shipping address</div>
                <address class="address-block"><strong>${escapeHtml(name)}</strong>${escapeHtml(order.address1)}${order.address2 ? `<br>${escapeHtml(order.address2)}` : ''}<br>${escapeHtml(order.city)}, ${escapeHtml(order.state)} ${escapeHtml(order.pincode)}<br>${escapeHtml(order.country || 'India')}</address>
              </div>
              <div>
                <div class="field-label" style="margin-bottom:3px">Billing address</div>
                <p class="card-sub">Same as shipping address.</p>
              </div>
            </div>
          </section>

          <section class="card" aria-labelledby="order-payment-title">
            <div class="card-head">
              <div><h2 class="card-title" id="order-payment-title">Payment</h2><p class="card-sub">${escapeHtml(methodLabel(order.payment_method))} · demo method</p></div>
              ${paymentBadge(order.payment_status)}
            </div>
            <div class="card-body">
              <div class="field" style="margin-bottom:6px">
                <label for="payment-status-select">Payment status</label>
                <select id="payment-status-select" class="select" data-payment-select>${payOptions}</select>
              </div>
              <p class="field-hint">No real money moves in this demo. Updating the status records an event in the timeline.</p>
            </div>
          </section>

          <section class="card" aria-labelledby="order-tracking-title">
            <div class="card-head">
              <div><h2 class="card-title" id="order-tracking-title">Tracking</h2><p class="card-sub">Shared with the customer on their order page.</p></div>
            </div>
            <div class="card-body">
              <form data-tracking-form novalidate>
                <div class="field" style="margin-bottom:10px">
                  <label for="tracking-number">Tracking number</label>
                  <input class="input" id="tracking-number" data-tracking-input type="text" maxlength="120" autocomplete="off" placeholder="e.g. SFDEMO1001" value="${escapeHtml(order.tracking_number || '')}">
                </div>
                <button type="submit" class="btn btn-secondary" data-save-tracking>${icon('check', 15)} Save tracking</button>
              </form>
            </div>
          </section>

          <section class="card" aria-labelledby="order-note-title">
            <div class="card-head">
              <div><h2 class="card-title" id="order-note-title">Internal note</h2><p class="card-sub">Only visible to the team in admin.</p></div>
            </div>
            <div class="card-body">
              <div class="field" style="margin-bottom:10px">
                <label for="admin-note" class="field-label" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Internal note</label>
                <textarea class="textarea" id="admin-note" data-note-input maxlength="2000" rows="3" placeholder="Add packing instructions or context for the team…">${escapeHtml(order.admin_note || '')}</textarea>
              </div>
              <button type="button" class="btn btn-secondary" data-save-note>${icon('edit', 15)} Save note</button>
            </div>
          </section>

          <section class="card" aria-label="Order cancellation">
            <div class="danger-zone">
              ${cancelled
                ? `<p>This order is cancelled. Reopening reserves its items from stock again.</p><button type="button" class="btn btn-secondary btn-sm" data-action="reopen">${icon('undo', 14)} Reopen order</button>`
                : `<p>Cancelling returns every item to stock and records the change in the timeline.</p><button type="button" class="btn btn-danger-outline btn-sm" data-action="cancel">${icon('trash', 14)} Cancel order</button>`}
            </div>
          </section>
        </div>
      </div>`;
  }

  async function orderDetail(main, route, token) {
    let order;
    try {
      const data = await api('/orders/' + encodeURIComponent(route.id));
      order = data.order;
    } catch (error) {
      if (!Admin.isCurrent(token)) return;
      if (error.status === 404) {
        main.innerHTML = `<a class="back-link" href="#/orders">${icon('arrow-left', 14)} Orders</a><div class="card"><div class="card-body">${emptyState({ iconName: 'orders', title: 'Order not found', text: 'This order may have been removed, or the link is incorrect.', action: `<a class="btn btn-secondary" href="#/orders">Back to orders</a>` })}</div></div>`;
        return;
      }
      throw error;
    }
    if (!Admin.isCurrent(token)) return;

    function paint() {
      main.innerHTML = orderDetailHtml(order);
      bind();
    }

    async function patch(payload, message, options = {}) {
      const btn = options.button || null;
      if (btn) {
        btn.classList.add('is-loading');
        btn.disabled = true;
      }
      if (options.select) options.select.disabled = true;
      try {
        const data = await api('/orders/' + order.id, { method: 'PATCH', body: payload });
        order = data.order;
        paint();
        toast(message || 'Order updated.');
        Admin.refreshNavCounts();
      } catch (error) {
        toast(error.message || 'Could not update the order.', 'error');
        if (options.select) {
          options.select.disabled = false;
          options.select.value = options.select.dataset.previous || '';
        } else if (btn && btn.isConnected) {
          btn.classList.remove('is-loading');
          btn.disabled = false;
        }
      }
    }

    function openFulfillModal() {
      const modal = openModal({
        title: 'Mark as fulfilled',
        subtitle: `Order ${order.order_number} · ${order.items.length} ${order.items.length === 1 ? 'line' : 'lines'}`,
        size: 'sm',
        body: `
          <form id="fulfill-form" novalidate>
            <p class="confirm-copy">This tells the customer their order has been packed and handed to the courier. You can add or change the tracking number later.</p>
            ${order.payment_status === 'pending' ? `<div class="info-banner" style="margin-top:12px;margin-bottom:0">${icon('info', 16)}<span>This order is still marked <strong>unpaid</strong>. You can mark it as paid separately once payment is collected.</span></div>` : ''}
            <div class="field" style="margin-top:14px;margin-bottom:0">
              <label for="fulfill-tracking">Tracking number <span class="opt">optional</span></label>
              <input class="input" id="fulfill-tracking" name="tracking" type="text" maxlength="120" autocomplete="off" placeholder="e.g. SFDEMO1001" value="${escapeHtml(order.tracking_number || '')}">
              <span class="field-hint">Shown to the customer on their order confirmation page.</span>
            </div>
          </form>`,
        footer: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" data-fulfill-confirm>${icon('check', 15)} Mark as fulfilled</button>`,
        initialFocus: '#fulfill-tracking',
      });
      const confirmBtn = modal.overlay.querySelector('[data-fulfill-confirm]');
      const input = modal.overlay.querySelector('#fulfill-tracking');
      function submit() {
        const tracking = input.value.trim();
        modal.close();
        patch({ fulfillment_status: 'fulfilled', tracking_number: tracking }, 'Order marked as fulfilled.');
      }
      confirmBtn.addEventListener('click', submit);
      modal.overlay.querySelector('#fulfill-form').addEventListener('submit', (event) => {
        event.preventDefault();
        submit();
      });
    }

    async function handleAction(action, btn) {
      if (action === 'fulfill') {
        openFulfillModal();
        return;
      }
      if (action === 'unfulfill') {
        const ok = await confirm({ title: 'Mark as unfulfilled?', message: 'The order will move back to <strong>Unfulfilled</strong> and can be fulfilled again later. Its tracking number is kept.', confirmLabel: 'Mark as unfulfilled' });
        if (ok) patch({ fulfillment_status: 'unfulfilled' }, 'Order moved back to unfulfilled.', { button: btn });
        return;
      }
      if (action === 'reopen') {
        const ok = await confirm({ title: 'Reopen this order?', message: 'The order becomes <strong>Unfulfilled</strong> again and its items are reserved from stock. You can cancel it again later if needed.', confirmLabel: 'Reopen order' });
        if (ok) patch({ fulfillment_status: 'unfulfilled' }, 'Order reopened as unfulfilled.', { button: btn });
        return;
      }
      if (action === 'cancel') {
        const ok = await confirm({ title: 'Cancel this order?', message: `Every item in <strong>${escapeHtml(order.order_number)}</strong> will be returned to stock and the customer will see the order as cancelled. You can reopen it later.`, confirmLabel: 'Cancel order', danger: true });
        if (ok) patch({ fulfillment_status: 'cancelled' }, 'Order cancelled and stock restored.', { button: btn });
        return;
      }
      if (action === 'mark-paid') {
        patch({ payment_status: 'paid' }, 'Order marked as paid.', { button: btn });
      }
    }

    function bind() {
      $$('[data-action]', main).forEach((btn) => {
        btn.addEventListener('click', () => handleAction(btn.dataset.action, btn));
      });

      const paymentSelect = $('[data-payment-select]', main);
      if (paymentSelect) {
        paymentSelect.dataset.previous = order.payment_status;
        paymentSelect.addEventListener('change', () => {
          const next = paymentSelect.value;
          const labels = { paid: 'Order marked as paid.', pending: 'Payment marked as pending.', refunded: 'Payment marked as refunded.' };
          patch({ payment_status: next }, labels[next] || 'Payment status updated.', { select: paymentSelect });
        });
      }

      const trackingForm = $('[data-tracking-form]', main);
      if (trackingForm) {
        trackingForm.addEventListener('submit', (event) => {
          event.preventDefault();
          const input = $('[data-tracking-input]', main);
          const value = input.value.trim();
          if (value === (order.tracking_number || '')) {
            toast('Tracking number is unchanged.', 'info');
            return;
          }
          const btn = $('[data-save-tracking]', main);
          btn.classList.add('is-loading');
          btn.disabled = true;
          api('/orders/' + order.id, { method: 'PATCH', body: { tracking_number: value } })
            .then((data) => {
              order = data.order;
              paint();
              toast(value ? 'Tracking number saved.' : 'Tracking number removed.');
            })
            .catch((error) => {
              toast(error.message || 'Could not save tracking.', 'error');
              btn.classList.remove('is-loading');
              btn.disabled = false;
            });
        });
      }

      const noteBtn = $('[data-save-note]', main);
      if (noteBtn) {
        noteBtn.addEventListener('click', () => {
          const input = $('[data-note-input]', main);
          const value = input.value.trim();
          if (value === (order.admin_note || '')) {
            toast('Internal note is unchanged.', 'info');
            return;
          }
          noteBtn.classList.add('is-loading');
          noteBtn.disabled = true;
          api('/orders/' + order.id, { method: 'PATCH', body: { admin_note: value } })
            .then((data) => {
              order = data.order;
              paint();
              toast('Internal note saved.');
            })
            .catch((error) => {
              toast(error.message || 'Could not save the note.', 'error');
              noteBtn.classList.remove('is-loading');
              noteBtn.disabled = false;
            });
        });
      }
    }

    paint();
  }

  Admin.routes.orders = async function orders(main, route, token) {
    if (route.id) return orderDetail(main, route, token);
    return ordersList(main, route, token);
  };
})();
