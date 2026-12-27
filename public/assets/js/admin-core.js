/* Senfluve Admin — core: API client, UI primitives, shell, auth, router */
(function () {
  'use strict';

  const Admin = (window.Admin = window.Admin || {});
  Admin.routes = Admin.routes || {};
  Admin.state = { user: null, route: null, overview: null, navCounts: null };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ───────────── formatting ───────────── */
  const inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  const numFmt = new Intl.NumberFormat('en-IN');

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
  const fmtINR = (value) => '₹' + inrFmt.format(Number(value) || 0);
  const fmtNum = (value) => numFmt.format(Number(value) || 0);
  const fmtCompactINR = (value) => {
    const n = Number(value) || 0;
    if (n >= 100000) return '₹' + (n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.0+$/, '') + 'L';
    if (n >= 1000) return '₹' + (n / 1000).toFixed(n >= 10000 ? 1 : 2).replace(/\.0+$/, '') + 'k';
    return '₹' + inrFmt.format(n);
  };
  function parseDate(value) {
    if (!value) return null;
    let iso = String(value);
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(iso)) iso = iso.replace(' ', 'T') + 'Z';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function fmtDate(value, opts) {
    const d = value instanceof Date ? value : parseDate(value);
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', opts || { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtDateTime(value) {
    const d = value instanceof Date ? value : parseDate(value);
    if (!d) return '—';
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function fmtShortDate(value) {
    const d = value instanceof Date ? value : parseDate(value);
    if (!d) return '—';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function timeAgo(value) {
    const d = value instanceof Date ? value : parseDate(value);
    if (!d) return '—';
    const diff = Date.now() - d.getTime();
    const abs = Math.abs(diff);
    const mins = Math.round(abs / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
    const days = Math.round(hrs / 24);
    if (days < 7) return days + (days === 1 ? ' day ago' : ' days ago');
    return fmtDate(d);
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || '?';
  }
  function titleCase(value) {
    return String(value || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  function slugify(value) {
    return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  /* ───────────── icons ───────────── */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    orders: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2Z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    products: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><path d="M7.5 7.5h.01"/>',
    customers: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 2.6l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.17l-5.7 3 1.09-6.36-4.62-4.5 6.38-.93L12 2.6Z"/>',
    reviews: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/><path d="m12 7 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4L12 7Z"/>',
    messages: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    subscribers: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m5 12 4.5 4.5L19 6.5"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    'chevron-left': '<path d="m15 6-6 6 6 6"/>',
    'arrow-left': '<path d="M19 12H5m6-7-7 7 7 7"/>',
    'arrow-right': '<path d="M5 12h14m-7-7 7 7-7 7"/>',
    external: '<path d="M15 3h6v6M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    package: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8Z"/><path d="m3.3 7.3 8.7 5 8.7-5"/><path d="M12 22V12.3"/>',
    truck: '<path d="M1 4h14v12H1zM15 8h4l3 3v5h-7V8Z"/><circle cx="5.5" cy="18.5" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    alert: '<path d="m10.3 3.9-8.1 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.32 1.84.55 2.8.68A2 2 0 0 1 22 16.92Z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    sparkle: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3Z"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><path d="M7.5 7.5h.01"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  };
  function icon(name, size = 16, extraClass = '') {
    const body = ICONS[name];
    if (!body) return '';
    return `<svg class="icon ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ───────────── API ───────────── */
  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data || {};
    }
  }
  Admin.ApiError = ApiError;

  async function api(path, options = {}) {
    const { method = 'GET', body } = options;
    const headers = { Accept: 'application/json' };
    const init = { method, headers, credentials: 'same-origin' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch('/api/admin' + path, init);
    } catch (error) {
      throw new ApiError('We couldn’t reach the server. Check your connection and try again.', 0);
    }
    let data = {};
    try {
      data = await response.json();
    } catch (error) {
      data = {};
    }
    if (response.status === 401 && path !== '/login') {
      onUnauthorized();
      throw new ApiError(data.error || 'Unauthorized', 401, data);
    }
    if (!response.ok) {
      throw new ApiError(data.error || `Request failed (${response.status}).`, response.status, data);
    }
    return data;
  }
  Admin.api = api;

  /* ───────────── toasts ───────────── */
  function toast(message, type = 'success') {
    if (!message) return;
    const region = document.getElementById('admin-toast-region');
    if (!region) return;
    const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
    const el = document.createElement('div');
    el.className = 'toast is-' + type;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = icon(iconName, 17) + '<span>' + escapeHtml(message) + '</span>';
    region.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 240);
    }, 3800);
  }
  Admin.toast = toast;

  /* ───────────── modal system ───────────── */
  const modalStack = [];
  let modalSeq = 0;

  function focusableIn(container) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container
    ).filter((el) => el.offsetParent !== null);
  }

  function openModal(options) {
    const { title = '', subtitle = '', size = 'md', body = '', footer = '', onClose = null, initialFocus = null } = options;
    const root = document.getElementById('admin-modal-root');
    const prevFocus = document.activeElement;
    const id = 'admin-modal-title-' + ++modalSeq;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = String(200 + modalStack.length * 10);
    overlay.innerHTML = `
      <div class="modal modal-${size}" role="dialog" aria-modal="true" aria-labelledby="${id}" tabindex="-1">
        <div class="modal-head">
          <div><h2 class="modal-title" id="${id}">${escapeHtml(title)}</h2>${subtitle ? `<p class="modal-sub">${escapeHtml(subtitle)}</p>` : ''}</div>
          <button type="button" class="modal-close" data-modal-close aria-label="Close dialog">${icon('x', 18)}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
      </div>`;
    let closed = false;
    const modal = overlay.querySelector('.modal');
    const instance = {
      overlay,
      modal,
      close(result) {
        if (closed) return;
        closed = true;
        const index = modalStack.indexOf(instance);
        if (index >= 0) modalStack.splice(index, 1);
        overlay.remove();
        if (!modalStack.length) document.body.classList.remove('modal-open');
        if (onClose) onClose(result);
        const top = modalStack[modalStack.length - 1];
        if (top) {
          const target = top.lastFocus && top.overlay.contains(top.lastFocus) ? top.lastFocus : focusableIn(top.modal)[0];
          if (target) target.focus({ preventScroll: true });
        } else if (prevFocus && document.contains(prevFocus)) {
          prevFocus.focus({ preventScroll: true });
        }
      },
      lastFocus: null,
    };
    root.appendChild(overlay);
    modalStack.push(instance);
    document.body.classList.add('modal-open');

    overlay.addEventListener('mousedown', (event) => {
      if (event.target === overlay && modalStack[modalStack.length - 1] === instance) instance.close();
    });
    overlay.addEventListener('click', (event) => {
      if (event.target.closest('[data-modal-close]')) instance.close();
    });
    overlay.addEventListener('focusin', (event) => {
      if (modalStack[modalStack.length - 1] === instance) instance.lastFocus = event.target;
    });

    window.setTimeout(() => {
      let target = null;
      if (typeof initialFocus === 'string') target = overlay.querySelector(initialFocus);
      if (!target) target = overlay.querySelector('[autofocus]') || focusableIn(modal)[0] || modal;
      if (target) target.focus({ preventScroll: true });
    }, 30);
    return instance;
  }
  Admin.openModal = openModal;

  document.addEventListener('keydown', (event) => {
    const top = modalStack[modalStack.length - 1];
    if (!top) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      top.close();
      return;
    }
    if (event.key === 'Tab') {
      const items = focusableIn(top.modal);
      if (!items.length) {
        event.preventDefault();
        top.modal.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !top.modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !top.modal.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  function confirmDialog(options) {
    const { title = 'Are you sure?', message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false } = options;
    return new Promise((resolve) => {
      let confirmed = false;
      const instance = openModal({
        title,
        size: 'sm',
        body: `<p class="confirm-copy">${message}</p>`,
        footer: `<button type="button" class="btn btn-secondary" data-confirm-cancel>${escapeHtml(cancelLabel)}</button><button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok>${escapeHtml(confirmLabel)}</button>`,
        onClose: () => resolve(confirmed),
      });
      instance.overlay.querySelector('[data-confirm-cancel]').addEventListener('click', () => instance.close());
      const okBtn = instance.overlay.querySelector('[data-confirm-ok]');
      okBtn.addEventListener('click', () => {
        confirmed = true;
        instance.close();
      });
      okBtn.focus({ preventScroll: true });
    });
  }
  Admin.confirm = confirmDialog;

  /* ───────────── shared templates ───────────── */
  const starsHtml = (rating) => {
    const n = Math.round(Number(rating) || 0);
    let html = '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">';
    for (let i = 1; i <= 5; i += 1) html += icon('star', 13, i <= n ? '' : 'star-off');
    return html + '</span>';
  };
  Admin.starsHtml = starsHtml;

  function paymentBadge(status) {
    const map = { paid: ['success', 'Paid'], pending: ['warning', 'Unpaid'], refunded: ['neutral', 'Refunded'] };
    const [tone, label] = map[status] || ['neutral', titleCase(status)];
    return `<span class="badge badge-${tone}">${label}</span>`;
  }
  function fulfillmentBadge(status) {
    const map = { fulfilled: ['success', 'Fulfilled'], unfulfilled: ['warning', 'Unfulfilled'], cancelled: ['danger', 'Cancelled'] };
    const [tone, label] = map[status] || ['neutral', titleCase(status)];
    return `<span class="badge badge-${tone}">${label}</span>`;
  }
  Admin.paymentBadge = paymentBadge;
  Admin.fulfillmentBadge = fulfillmentBadge;

  function pageHead({ title, subtitle = '', actions = '', back = null }) {
    return `
      <div class="page-head">
        <div class="page-head-copy">
          ${back ? `<a class="back-link" href="${escapeHtml(back.href)}">${icon('arrow-left', 14)} ${escapeHtml(back.label)}</a>` : ''}
          <h1 class="page-title">${escapeHtml(title)}</h1>
          ${subtitle ? `<p class="page-sub">${subtitle}</p>` : ''}
        </div>
        ${actions ? `<div class="page-actions">${actions}</div>` : ''}
      </div>`;
  }
  function emptyState({ iconName = 'package', title, text = '', action = '' }) {
    return `<div class="empty-state"><span class="empty-icon">${icon(iconName, 22)}</span><p class="empty-title">${escapeHtml(title)}</p>${text ? `<p class="empty-text">${escapeHtml(text)}</p>` : ''}${action}</div>`;
  }
  function errorState(message) {
    return `<div class="empty-state error-state"><span class="empty-icon">${icon('alert', 22)}</span><p class="empty-title">Something went wrong</p><p class="empty-text">${escapeHtml(message || 'Please try again.')}</p><button type="button" class="btn btn-secondary" data-retry>${icon('refresh', 15)} Try again</button></div>`;
  }
  Admin.ui = { pageHead, emptyState, errorState };

  /* ───────────── shell ───────────── */
  const NAV_ITEMS = [
    { key: 'dashboard', label: 'Home', icon: 'home', href: '#/dashboard' },
    { key: 'orders', label: 'Orders', icon: 'orders', href: '#/orders', badge: 'orders' },
    { key: 'products', label: 'Products', icon: 'products', href: '#/products' },
    { key: 'customers', label: 'Customers', icon: 'customers', href: '#/customers' },
    { key: 'reviews', label: 'Reviews', icon: 'reviews', href: '#/reviews' },
    { key: 'messages', label: 'Messages', icon: 'messages', href: '#/messages', badge: 'messages' },
    { key: 'subscribers', label: 'Subscribers', icon: 'subscribers', href: '#/subscribers' },
    { key: 'settings', label: 'Settings', icon: 'settings', href: '#/settings' },
  ];

  function makeAvatar(name, extraClass = '') {
    return `<span class="avatar ${extraClass}" aria-hidden="true">${escapeHtml(initials(name))}</span>`;
  }
  Admin.avatar = makeAvatar;

  function renderShell() {
    const root = document.getElementById('admin-root');
    const user = Admin.state.user;
    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
          <div class="sidebar-brand">
            <span class="sidebar-mark" aria-hidden="true">S</span>
            <span class="sidebar-store"><strong>Senfluve</strong><small>Fragrance store · Demo</small></span>
          </div>
          <nav class="sidebar-nav" aria-label="Primary">
            ${NAV_ITEMS.map((item) => `
              <a class="nav-link" href="${item.href}" data-nav="${item.key}">
                ${icon(item.icon, 18)}<span class="nav-label">${item.label}</span>
                ${item.badge ? `<span class="nav-badge" data-nav-badge="${item.badge}" hidden></span>` : ''}
              </a>`).join('')}
          </nav>
          <div class="sidebar-demo-tag"><strong>Demo workspace.</strong> Orders, reviews and payments are sample data. No real transactions are processed.</div>
          <div class="sidebar-foot">
            <div class="sidebar-divider" role="presentation"></div>
            <a class="nav-link" href="/" target="_blank" rel="noopener">${icon('external', 16)}<span class="nav-label">View storefront</span></a>
            <button type="button" class="nav-link" data-logout style="width:100%;border:0;background:transparent;text-align:left">${icon('logout', 16)}<span class="nav-label">Sign out</span></button>
            <div class="sidebar-user">
              ${makeAvatar(user.name)}
              <span class="sidebar-user-info"><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></span>
            </div>
          </div>
        </aside>
        <button type="button" class="sidebar-backdrop" data-sidebar-close aria-label="Close navigation"></button>
        <div class="admin-frame">
          <header class="admin-topbar">
            <button type="button" class="btn btn-ghost btn-icon hamburger" data-sidebar-toggle aria-label="Open navigation" aria-controls="admin-sidebar" aria-expanded="false">${icon('menu', 20)}</button>
            <div class="topbar-left">
              <div class="global-search" data-global-search>
                <div class="search-field">
                  ${icon('search', 16)}
                  <input type="search" id="global-search-input" placeholder="Search orders, products, customers…" autocomplete="off" aria-label="Search orders, products and customers" aria-controls="global-search-results" aria-expanded="false">
                  <button type="button" class="search-clear" data-search-clear aria-label="Clear search" hidden>${icon('x', 14)}</button>
                </div>
                <div class="search-dropdown" id="global-search-results" role="region" aria-label="Search results" hidden></div>
              </div>
            </div>
            <div class="topbar-right">
              <a class="topbar-store-link" href="/" target="_blank" rel="noopener" title="Open storefront in a new tab">${icon('external', 15)}<span>View store</span></a>
              <div class="topbar-user">${makeAvatar(user.name, 'avatar-sm')}<div><strong>${escapeHtml(user.name)}</strong><small>Store owner</small></div></div>
            </div>
          </header>
          <main class="admin-main" id="admin-main" tabindex="-1"></main>
        </div>
      </div>`;
    wireShell();
  }

  /* ───────────── off-canvas sidebar (mobile / tablet) ───────────── */
  let sidebarReturnFocus = null;

  function openSidebar() {
    if (document.body.classList.contains('sidebar-open')) return;
    const sidebar = document.getElementById('admin-sidebar');
    if (!sidebar) return;
    sidebarReturnFocus = document.activeElement;
    document.body.classList.add('sidebar-open');
    const btn = $('[data-sidebar-toggle]');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const target = sidebar.querySelector('.nav-link.is-active') || sidebar.querySelector('.nav-link');
    if (target) target.focus({ preventScroll: true });
  }
  function closeSidebar({ restoreFocus = false } = {}) {
    if (!document.body.classList.contains('sidebar-open')) return;
    document.body.classList.remove('sidebar-open');
    const btn = $('[data-sidebar-toggle]');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    const target = sidebarReturnFocus || btn;
    sidebarReturnFocus = null;
    if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
      target.focus({ preventScroll: true });
    }
  }

  function updateNav(name) {
    const map = { order: 'orders', product: 'products', customer: 'customers', dashboard: 'dashboard' };
    const key = map[name] || name;
    $$('.sidebar-nav [data-nav]').forEach((link) => {
      const active = link.dataset.nav === key;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function updateNavBadge(kind, count, alert = false) {
    const el = document.querySelector(`[data-nav-badge="${kind}"]`);
    if (!el) return;
    if (!count) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    el.textContent = count > 99 ? '99+' : String(count);
    el.classList.toggle('is-alert', alert);
  }
  Admin.updateNavBadge = updateNavBadge;

  async function refreshNavCounts() {
    try {
      const data = await api('/orders');
      Admin.state.navCounts = data.counts;
      updateNavBadge('orders', data.counts.unfulfilled, true);
    } catch (error) {
      /* non-critical */
    }
  }
  Admin.refreshNavCounts = refreshNavCounts;

  function wireShell() {
    const sidebarBtn = $('[data-sidebar-toggle]');
    if (sidebarBtn) sidebarBtn.addEventListener('click', openSidebar);
    const backdrop = $('[data-sidebar-close]');
    if (backdrop) backdrop.addEventListener('click', () => closeSidebar({ restoreFocus: true }));
    $$('.sidebar-nav a[data-nav]').forEach((link) => link.addEventListener('click', () => closeSidebar()));
    const logoutBtn = $('[data-logout]');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        const ok = await confirmDialog({ title: 'Sign out of Senfluve admin?', message: 'You’ll need to sign in again to manage orders and products.', confirmLabel: 'Sign out' });
        if (!ok) return;
        try {
          await api('/logout', { method: 'POST' });
        } catch (error) {
          /* session may already be gone */
        }
        Admin.state.user = null;
        Admin.state.navCounts = null;
        renderLogin();
        toast('You have been signed out.', 'info');
      });
    }
    initGlobalSearch();
  }

  /* ───────────── global search ───────────── */
  function initGlobalSearch() {
    const wrap = $('[data-global-search]');
    const input = document.getElementById('global-search-input');
    const panel = document.getElementById('global-search-results');
    const clearBtn = $('[data-search-clear]', wrap);
    if (!wrap || !input || !panel) return;
    let timer = null;
    let seq = 0;
    let lastResults = null;

    function setOpen(open) {
      panel.hidden = !open;
      input.setAttribute('aria-expanded', String(open));
    }
    function close() {
      setOpen(false);
    }
    function resultButtons(data, q) {
      let html = '';
      if (data.orders && data.orders.length) {
        html += '<div class="search-group-title">Orders</div>' + data.orders.map((o) => `
          <button type="button" class="search-item" data-search-href="#/orders/${o.id}">
            ${icon('orders', 17)}<span class="search-item-main"><strong>${escapeHtml(o.order_number)} · ${escapeHtml(o.customer)}</strong><small>${fmtINR(o.total)}</small></span>${icon('chevron-right', 14)}
          </button>`).join('');
      }
      if (data.products && data.products.length) {
        html += '<div class="search-group-title">Products</div>' + data.products.map((p) => `
          <button type="button" class="search-item" data-search-href="#/products?edit=${p.id}">
            <img src="${escapeHtml(p.image)}" alt="" width="30" height="38">${icon('products', 0)}
            <span class="search-item-main"><strong>${escapeHtml(p.name)}</strong><small>${fmtINR(p.min_price)} · ${titleCase(p.status)}</small></span>${icon('chevron-right', 14)}
          </button>`).join('');
      }
      if (data.customers && data.customers.length) {
        html += '<div class="search-group-title">Customers</div>' + data.customers.map((c) => `
          <button type="button" class="search-item" data-search-href="#/customers?open=${encodeURIComponent(c.email)}">
            ${icon('customers', 17)}<span class="search-item-main"><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.email)}</small></span><span class="search-item-side">${fmtINR(c.total_spent)}</span>
          </button>`).join('');
      }
      const total = (data.orders || []).length + (data.products || []).length + (data.customers || []).length;
      if (!total) html = `<div class="search-empty">No results for “${escapeHtml(q)}”. Try an order number, customer email or product name.</div>`;
      html += `<button type="button" class="search-item" data-search-href="#/search?q=${encodeURIComponent(q)}"><span class="search-item-main"><strong>View all results for “${escapeHtml(q)}”</strong></span>${icon('arrow-right', 15)}</button>`;
      return html;
    }
    async function run(query) {
      const q = query.trim();
      if (!q) {
        lastResults = null;
        panel.innerHTML = '<div class="search-empty">Search for an order number, customer or product.</div>';
        setOpen(document.activeElement === input);
        return;
      }
      const mySeq = ++seq;
      panel.innerHTML = '<div class="search-empty">Searching…</div>';
      setOpen(true);
      try {
        const data = await api('/search?q=' + encodeURIComponent(q));
        if (mySeq !== seq) return;
        lastResults = data;
        panel.innerHTML = resultButtons(data, q);
      } catch (error) {
        if (mySeq !== seq) return;
        panel.innerHTML = `<div class="search-empty">${escapeHtml(error.message || 'Search is unavailable right now.')}</div>`;
      }
    }
    input.addEventListener('input', () => {
      clearBtn.hidden = !input.value;
      window.clearTimeout(timer);
      const value = input.value;
      if (!value.trim()) {
        seq += 1;
        lastResults = null;
        panel.innerHTML = '<div class="search-empty">Search for an order number, customer or product.</div>';
        setOpen(document.activeElement === input);
        return;
      }
      panel.innerHTML = '<div class="search-empty">Searching…</div>';
      setOpen(true);
      timer = window.setTimeout(() => run(value), 220);
    });
    input.addEventListener('focus', () => {
      if (input.value.trim()) run(input.value);
      else {
        panel.innerHTML = '<div class="search-empty">Search for an order number, customer or product.</div>';
        setOpen(true);
      }
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        close();
        input.blur();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        const q = input.value.trim();
        if (!q) return;
        window.clearTimeout(timer);
        close();
        input.blur();
        Admin.go('#/search?q=' + encodeURIComponent(q));
      } else if (event.key === 'ArrowDown') {
        const first = panel.querySelector('.search-item');
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    panel.addEventListener('keydown', (event) => {
      const items = $$('.search-item', panel);
      const index = items.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        (items[Math.min(items.length - 1, index + 1)] || input).focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (index <= 0) input.focus();
        else items[index - 1].focus();
      } else if (event.key === 'Escape') {
        close();
        input.focus();
      }
    });
    panel.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-search-href]');
      if (!btn) return;
      close();
      input.value = '';
      clearBtn.hidden = true;
      input.blur();
      Admin.go(btn.dataset.searchHref);
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.hidden = true;
      lastResults = null;
      seq += 1;
      panel.innerHTML = '<div class="search-empty">Search for an order number, customer or product.</div>';
      setOpen(true);
      input.focus();
    });
    document.addEventListener('mousedown', (event) => {
      if (!wrap.contains(event.target)) close();
    });
  }

  /* ───────────── login ───────────── */
  function renderLogin(notice = '') {
    closeSidebar();
    document.body.classList.remove('modal-open');
    while (modalStack.length) modalStack[modalStack.length - 1].close();
    const root = document.getElementById('admin-root');
    document.title = 'Sign in · Senfluve Admin';
    // The server marks the shell with data-demo="false" in production so demo hints stay private.
    const demo = document.body.dataset.demo !== 'false';
    root.innerHTML = `
      <main class="login-screen">
        <section class="login-brand" aria-label="About the Senfluve admin demo">
          <div class="login-logo">SENFLUVE<span>.</span></div>
          <div class="login-brand-copy">
            <span class="eyebrow">Store admin · Demo workspace</span>
            <h1>Run the house of <em>scent.</em></h1>
            <p>A calm, Shopify-style console for the Senfluve demo storefront. Manage orders, stock, customer questions and the content your customers see.</p>
            <ul class="login-points">
              <li>${icon('orders', 17)} Fulfil orders, add tracking and take notes</li>
              <li>${icon('products', 17)} Edit fragrances, prices, sizes and stock</li>
              <li>${icon('reviews', 17)} Curate reviews, messages and subscribers</li>
              <li>${icon('settings', 17)} Update homepage, shipping and contact details</li>
            </ul>
          </div>
          <p class="login-brand-foot">Senfluve eau de parfum · Pune, India<br>Demo environment — no real payments are collected and all sample data is illustrative.</p>
        </section>
        <section class="login-panel">
          <div class="login-card">
            <span class="login-card-tag">${icon('settings', 14)} Senfluve admin</span>
            <h2>Sign in to your store</h2>
            <p class="login-sub">${demo ? 'Use the demo admin credentials below to explore the full order and catalog workflow.' : 'Sign in with your store admin email and password.'}</p>
            <div id="login-error" class="login-error" role="alert" ${notice ? '' : 'hidden'}>${icon('alert', 16)}<span>${escapeHtml(notice || '')}</span></div>
            <form id="login-form" novalidate>
              <div class="field">
                <label for="login-email">Email address</label>
                <input class="input" type="email" id="login-email" name="email" autocomplete="username" placeholder="you@yourstore.com" required>
              </div>
              <div class="field">
                <label for="login-password">Password</label>
                <input class="input" type="password" id="login-password" name="password" autocomplete="current-password" placeholder="Enter your password" required>
              </div>
              <button type="submit" class="btn btn-primary login-submit" id="login-submit">Sign in</button>
            </form>
            ${
              demo
                ? `<div class="demo-creds">
              <div class="demo-creds-head"><strong>Demo credentials</strong><button type="button" class="btn btn-secondary btn-sm" id="fill-demo">Use demo admin</button></div>
              <dl>
                <dt>Email</dt><dd>admin@senfluve.com</dd>
                <dt>Password</dt><dd>admin1234</dd>
              </dl>
              <p>This is a public demo account. Please don’t enter real personal or payment information anywhere in the admin.</p>
            </div>`
                : ''
            }
            <a class="login-back" href="/">${icon('arrow-left', 14)} Back to the Senfluve storefront</a>
          </div>
        </section>
      </main>`;

    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const submitBtn = document.getElementById('login-submit');
    const errorBox = document.getElementById('login-error');
    const fillBtn = document.getElementById('fill-demo');

    function showError(message) {
      errorBox.hidden = !message;
      const span = errorBox.querySelector('span');
      if (span) span.textContent = message || '';
    }
    if (fillBtn) {
      fillBtn.addEventListener('click', () => {
        emailInput.value = 'admin@senfluve.com';
        passwordInput.value = 'admin1234';
        showError('');
        submitBtn.focus();
      });
    }
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      showError('');
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      if (!email || !password) {
        showError('Enter your email and password to continue.');
        (email ? passwordInput : emailInput).focus();
        return;
      }
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      try {
        const data = await api('/login', { method: 'POST', body: { email, password } });
        Admin.state.user = data.user;
        renderShell();
        Admin.toast('Welcome back, ' + data.user.name.split(' ')[0] + '.');
        refreshNavCounts();
        if (!location.hash || location.hash === '#/' || location.hash === '#') location.hash = '#/dashboard';
        else handleRoute();
      } catch (error) {
        showError(error.message || 'We could not sign you in.');
        passwordInput.select();
      } finally {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
      }
    });
    window.setTimeout(() => emailInput.focus({ preventScroll: true }), 60);
  }
  Admin.renderLogin = renderLogin;

  function onUnauthorized() {
    if (!Admin.state.user) return;
    Admin.state.user = null;
    Admin.state.navCounts = null;
    renderLogin('Your session has expired. Please sign in again.');
  }

  /* ───────────── router ───────────── */
  let renderToken = 0;
  Admin.isCurrent = (token) => token === renderToken;

  /* Wide tables scroll inside their card; make those scroll regions reachable by keyboard. */
  function markScrollRegions(root) {
    $$('.table-wrap', root).forEach((wrap) => {
      if (wrap.hasAttribute('tabindex')) return;
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('role', 'region');
      const label = wrap.querySelector('.sr-only') || (wrap.closest('.card') && wrap.closest('.card').querySelector('.sr-only'));
      wrap.setAttribute('aria-label', (label && label.textContent.trim()) || 'Data table');
    });
  }

  function parseRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const [pathPart, queryPart = ''] = raw.split('?');
    const parts = pathPart.split('/').filter(Boolean).map((part) => {
      try {
        return decodeURIComponent(part);
      } catch (error) {
        return part;
      }
    });
    const query = {};
    new URLSearchParams(queryPart).forEach((value, key) => {
      query[key] = value;
    });
    return { name: parts[0] || 'dashboard', id: parts[1] || '', parts, query, raw };
  }

  function handleRoute() {
    if (!Admin.state.user) return;
    const main = document.getElementById('admin-main');
    if (!main) return;
    closeSidebar();
    const route = parseRoute();
    Admin.state.route = route;
    const token = ++renderToken;
    const handler = Admin.routes[route.name] || Admin.routes.notfound;
    updateNav(route.name);
    const titles = { dashboard: 'Home', orders: 'Orders', products: 'Products', customers: 'Customers', reviews: 'Reviews', messages: 'Messages', subscribers: 'Subscribers', settings: 'Settings', search: 'Search' };
    document.title = (titles[route.name] || 'Not found') + ' · Senfluve Admin';
    main.innerHTML = `<div class="spinner-row" role="status"><span class="spinner" aria-hidden="true"></span><span>Loading…</span></div>`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    Promise.resolve()
      .then(() => handler(main, route, token))
      .then(() => {
        if (token === renderToken && document.contains(main)) markScrollRegions(main);
      })
      .catch((error) => {
        if (error && error.status === 401) return;
        if (token !== renderToken || !document.contains(main)) return;
        main.innerHTML = `<div class="card"><div class="card-body">${errorState(error && error.message)}</div></div>`;
        const retry = main.querySelector('[data-retry]');
        if (retry) retry.addEventListener('click', handleRoute);
      });
  }
  Admin.refresh = handleRoute;
  Admin.go = (href) => {
    if (location.hash === href) handleRoute();
    else location.hash = href;
  };
  Admin.reload = handleRoute;

  window.addEventListener('hashchange', () => {
    if (Admin.state.user) handleRoute();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalStack.length) {
      closeSidebar({ restoreFocus: true });
      return;
    }
    /* keep keyboard focus inside the off-canvas sidebar while it is open */
    if (event.key === 'Tab' && !modalStack.length && document.body.classList.contains('sidebar-open')) {
      const sidebar = document.getElementById('admin-sidebar');
      if (!sidebar) return;
      const items = focusableIn(sidebar);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-retry]')) handleRoute();
  });

  /* ───────────── boot ───────────── */
  Admin.ready = false;

  async function boot() {
    Admin.ready = true;
    try {
      const data = await api('/me');
      Admin.state.user = data.user;
      renderShell();
      refreshNavCounts();
      handleRoute();
    } catch (error) {
      if (error && error.status === 401) {
        renderLogin();
        return;
      }
      const root = document.getElementById('admin-root');
      root.innerHTML = `<div class="admin-boot"><div class="card" style="max-width:420px"><div class="card-body">${errorState(error && error.message)}</div></div></div>`;
      const retry = root.querySelector('[data-retry]');
      if (retry) retry.addEventListener('click', () => location.reload());
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  Admin.utils = { $, $$, escapeHtml, fmtINR, fmtNum, fmtCompactINR, fmtDate, fmtDateTime, fmtShortDate, timeAgo, initials, titleCase, slugify, parseDate };
  Object.assign(Admin, { icon, pageHead, emptyState, errorState });
})();
