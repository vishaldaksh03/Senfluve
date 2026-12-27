'use strict';

const { escapeHtml, formatINR, stripTags, truncate, pluralize } = require('../lib/util');
const { heroBottleSvg } = require('../lib/art');

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/>',
  bag: '<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12 4.5 4.5L19 6.5"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="2.4"/>',
  play: '<path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" stroke="none"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  droplet: '<path d="M12 3.2c3.7 4.2 6 7 6 10.3a6 6 0 0 1-12 0c0-3.3 2.3-6.1 6-10.3Z"/><path d="M9.2 14.2a3 3 0 0 0 2.5 2.9"/>',
  feather: '<path d="M20 4c-6 0-12 4-13 10l-2 6M5 14h9M8 10h7"/><path d="M14 20 20 4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
  shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v4H3zM12 7v13"/><path d="M12 7c-2-4-6-4-6-1.5S9.5 7 12 7Zm0 0c2-4 6-4 6-1.5S14.5 7 12 7Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  phone: '<path d="M6.5 3.5 9 8 7.2 9.8a15 15 0 0 0 7 7L16 15l4.5 2.5c.3 2.4-1.2 3.7-3.4 3.3C10.8 19.6 4.4 13.2 3.2 6.9 2.8 4.7 4.1 3.2 6.5 3.5Z"/>',
  pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  sparkle: '<path d="M12 2.8c.8 5.2 3.2 7.6 8.4 8.4-5.2.8-7.6 3.2-8.4 8.4-.8-5.2-3.2-7.6-8.4-8.4 5.2-.8 7.6-3.2 8.4-8.4Z"/><path d="M19 16.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3Z"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  leaf: '<path d="M20 4C11 4 5 8 5 15c0 2.5 2 5 5 5 7 0 10-6 10-16Z"/><path d="M4 21c2-6 6-10 12-13"/>',
  heart: '<path d="M12 20.5S3.5 15.7 3.5 9.4A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 3c0 6.3-8.5 11.1-8.5 11.1Z"/>',
  package: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M10 6H5v13h13v-5"/>',
  home: '<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3v-9Z"/>',
  tags: '<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4.5a4 4 0 0 1 0 7.5M18 14a5 5 0 0 1 4 5"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
};

function icon(name, size = 18, className = '') {
  const body = ICONS[name] || '';
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

function stars(rating, { className = '' } = {}) {
  const rounded = Math.round(Number(rating) || 0);
  const starEls = [1, 2, 3, 4, 5]
    .map((n) => `<span class="star ${n <= rounded ? 'is-on' : ''}">${icon('star', 13)}</span>`)
    .join('');
  return `<span class="stars ${className}" role="img" aria-label="${Number(rating).toFixed(1)} out of 5 stars">${starEls}</span>`;
}

function renderAnnouncementBar(announcements) {
  const items = (announcements || []).filter(Boolean);
  if (!items.length) return '';
  const repeats = Math.max(2, Math.ceil(8 / items.length));
  const groupItems = Array.from({ length: repeats }, () => items).flat();
  const group = groupItems
    .map(
      (item) =>
        `<span class="announcement-item"><span class="announcement-dot" aria-hidden="true"></span>${escapeHtml(item)}</span>`
    )
    .join('');
  return `
  <div class="announcement" data-motion-region>
    <div class="announcement-viewport">
      <div class="announcement-track marquee-track">
        <div class="announcement-group marquee-group">${group}</div>
        <div class="announcement-group marquee-group" aria-hidden="true">${group}</div>
      </div>
    </div>
    <button class="marquee-toggle marquee-toggle-bar" type="button" data-motion-toggle aria-label="Pause announcements" aria-pressed="false">
      <span class="motion-icon-pause">${icon('pause', 11)}</span>
      <span class="motion-icon-play">${icon('play', 11)}</span>
    </button>
  </div>`;
}

function renderHeader({ site, cart, user, active = '' }) {
  const nav = [
    { label: 'Shop all', href: '/shop', key: 'shop' },
    { label: 'About', href: '/about', key: 'about' },
    { label: 'Contact', href: '/contact', key: 'contact' },
  ];
  const navHtml = nav
    .map(
      (item) =>
        `<a class="header-link ${active === item.key ? 'is-active' : ''}" href="${item.href}" ${active === item.key ? 'aria-current="page"' : ''}>${item.label}</a>`
    )
    .join('');
  const count = Number(cart?.count || 0);
  return `
  <header class="site-header" id="site-header">
    <div class="header-inner page-shell">
      <div class="header-left">
        <button class="icon-btn header-menu-btn" type="button" data-menu-open aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false">${icon('menu', 22)}</button>
        <nav class="desktop-nav" aria-label="Primary">${navHtml}</nav>
      </div>
      <a class="wordmark" href="/" aria-label="Senfluve home">SENFLUVE</a>
      <div class="header-right">
        <button class="icon-btn" type="button" data-search-open aria-label="Search fragrances" aria-controls="search-overlay">${icon('search', 19)}</button>
        <a class="icon-btn header-account-link" href="/account" aria-label="${user ? 'My account' : 'Sign in to your account'}">${icon('user', 19)}</a>
        <button class="icon-btn bag-button" type="button" data-cart-open aria-label="Open bag, ${pluralize(count, 'item')}" aria-controls="cart-drawer">
          ${icon('bag', 20)}
          <span class="bag-count" data-cart-count ${count === 0 ? 'hidden' : ''}>${count}</span>
        </button>
      </div>
    </div>
  </header>`;
}

function renderMobileMenu({ site, user, discovery }) {
  return `
  <div class="mobile-menu" id="mobile-menu" aria-hidden="true">
    <div class="mobile-menu-backdrop" data-menu-close></div>
    <div class="mobile-menu-panel" role="dialog" aria-modal="true" aria-label="Site menu">
      <div class="mobile-menu-head">
        <a class="wordmark wordmark-small" href="/">SENFLUVE</a>
        <button class="icon-btn" type="button" data-menu-close aria-label="Close menu">${icon('close', 22)}</button>
      </div>
      <nav class="mobile-nav" aria-label="Mobile">
        <a href="/shop">Shop all ${icon('arrow-up-right', 18)}</a>
        <a href="/about">About ${icon('arrow-up-right', 18)}</a>
        <a href="/contact">Contact ${icon('arrow-up-right', 18)}</a>
        <a href="/account">${user ? 'My account' : 'Sign in'} ${icon('arrow-up-right', 18)}</a>
      </nav>
      <div class="mobile-menu-group">
        <span class="eyebrow">Shop by mood</span>
        <div class="chip-row">
          <a class="filter-chip" href="/shop?mood=Fresh">Fresh</a>
          <a class="filter-chip" href="/shop?mood=Woody">Woody</a>
          <a class="filter-chip" href="/shop?mood=Floral">Floral</a>
          <a class="filter-chip" href="/shop?mood=Warm">Warm</a>
        </div>
      </div>
      ${
        discovery
          ? `<a class="mobile-menu-feature" href="/product/${escapeHtml(discovery.slug)}">
              <img src="${escapeHtml(discovery.cover_image)}" alt="" width="72" height="84" loading="lazy">
              <span><span class="eyebrow">Not sure where to start?</span><strong>${escapeHtml(discovery.name)}</strong><small>${formatINR(discovery.min_price)} · ${escapeHtml(discovery.variants[0]?.label || '')}</small></span>
            </a>`
          : ''
      }
      <div class="mobile-menu-foot">
        <a href="mailto:${escapeHtml(site.contact_email)}">${icon('mail', 16)} ${escapeHtml(site.contact_email)}</a>
        <a href="tel:${escapeHtml(String(site.contact_phone).replace(/[^\d+]/g, ''))}">${icon('phone', 16)} ${escapeHtml(site.contact_phone)}</a>
        <p>${escapeHtml(site.address)}</p>
      </div>
    </div>
  </div>`;
}

function renderSearchOverlay() {
  return `
  <div class="search-overlay" id="search-overlay" aria-hidden="true">
    <button class="search-backdrop" type="button" data-search-close aria-label="Close search"></button>
    <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search Senfluve">
      <div class="search-panel-head">
        <span class="eyebrow">Find your scent</span>
        <button class="icon-btn" type="button" data-search-close aria-label="Close search">${icon('close', 22)}</button>
      </div>
      <form class="search-form" action="/search" method="get" role="search">
        ${icon('search', 22)}
        <label class="sr-only" for="site-search-input">Search fragrances</label>
        <input id="site-search-input" name="q" type="search" placeholder="Try “woody”, “rose” or “gift”" autocomplete="off" data-search-input>
        <button type="submit" class="btn btn-primary btn-small">Search</button>
      </form>
      <div class="search-quick" data-search-quick>
        <span class="search-label">Browse by mood</span>
        <div class="chip-row">
          <a class="filter-chip" href="/shop?mood=Fresh">Fresh</a>
          <a class="filter-chip" href="/shop?mood=Woody">Woody</a>
          <a class="filter-chip" href="/shop?mood=Floral">Floral</a>
          <a class="filter-chip" href="/shop?mood=Warm">Warm</a>
        </div>
      </div>
      <div class="search-results" data-search-results aria-live="polite"></div>
    </div>
  </div>`;
}

function renderCartPanel(cart) {
  const items = cart.items || [];
  const threshold = cart.free_shipping_threshold || 0;
  const remaining = cart.free_shipping_remaining || 0;
  const progress = threshold > 0 ? Math.min(100, Math.round((cart.subtotal / threshold) * 100)) : 100;
  let body = '';
  if (!items.length) {
    body = `
      <div class="cart-empty">
        <span class="empty-emblem">${icon('bag', 30)}</span>
        <h3>Your bag is waiting.</h3>
        <p>Start with a bestseller, follow a mood, or try five scents with the Discovery Set.</p>
        <a class="btn btn-primary" href="/shop">Explore the collection</a>
      </div>`;
  } else {
    const lines = items
      .map((item) => {
        const nextQty = Math.min(Math.min(10, item.stock), item.quantity + 1);
        const canInc = nextQty > item.quantity;
        return `
        <li class="cart-line">
          <a class="cart-line-media" href="/product/${escapeHtml(item.slug)}" aria-label="View ${escapeHtml(item.name)}">
            <img src="${escapeHtml(item.image)}" alt="" width="88" height="110" loading="lazy">
          </a>
          <div class="cart-line-info">
            <div class="cart-line-top">
              <div>
                <a class="cart-line-name" href="/product/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a>
                <p class="cart-line-meta">${escapeHtml(item.variant_label)} · Eau de parfum</p>
              </div>
              <span class="cart-line-price">${formatINR(item.line_total)}</span>
            </div>
            <div class="cart-line-actions">
              <div class="qty-stepper qty-stepper-small" role="group" aria-label="Quantity for ${escapeHtml(item.name)}">
                <form method="post" action="/cart/update" data-cart-form>
                  <input type="hidden" name="variant_id" value="${item.variant_id}">
                  <input type="hidden" name="quantity" value="${Math.max(1, item.quantity - 1)}">
                  <button type="submit" class="qty-btn" aria-label="Decrease quantity of ${escapeHtml(item.name)}" ${item.quantity <= 1 ? 'disabled' : ''}>${icon('minus', 14)}</button>
                </form>
                <span class="qty-value" aria-label="Quantity">${item.quantity}</span>
                <form method="post" action="/cart/update" data-cart-form>
                  <input type="hidden" name="variant_id" value="${item.variant_id}">
                  <input type="hidden" name="quantity" value="${nextQty}">
                  <button type="submit" class="qty-btn" aria-label="Increase quantity of ${escapeHtml(item.name)}" ${canInc ? '' : 'disabled'}>${icon('plus', 14)}</button>
                </form>
              </div>
              <form method="post" action="/cart/remove" data-cart-form class="cart-remove-form">
                <input type="hidden" name="variant_id" value="${item.variant_id}">
                <button type="submit" class="text-link cart-remove-btn">Remove</button>
              </form>
            </div>
          </div>
        </li>`;
      })
      .join('');
    body = `
      <div class="cart-drawer-shipping">
        <p>${
          cart.qualifies_free_shipping
            ? `${icon('check', 15)} You’ve unlocked complimentary shipping.`
            : `Add <strong>${formatINR(remaining)}</strong> more for complimentary shipping.`
        }</p>
        <div class="shipping-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="Free shipping progress"><span style="width:${progress}%"></span></div>
      </div>
      <ul class="cart-lines">${lines}</ul>`;
  }
  return `
  <div class="cart-drawer-panel" role="dialog" aria-modal="true" aria-label="Shopping bag">
    <div class="cart-drawer-head">
      <div>
        <span class="eyebrow">Your selection</span>
        <h2 class="cart-drawer-title">Your bag <span class="cart-count-pill" data-drawer-count>${cart.count || 0}</span></h2>
      </div>
      <button class="icon-btn" type="button" data-cart-close aria-label="Close bag">${icon('close', 22)}</button>
    </div>
    <div class="cart-drawer-body">${body}</div>
    ${
      items.length
        ? `<div class="cart-drawer-foot">
            <div class="cart-subtotal-row"><span>Subtotal</span><strong>${formatINR(cart.subtotal)}</strong></div>
            <p class="cart-footnote">Taxes included. ${cart.qualifies_free_shipping ? 'Shipping is on us.' : `Shipping calculated at checkout from ${formatINR(cart.shipping_fee)}.`}</p>
            <a class="btn btn-primary btn-block" href="/checkout">Continue to checkout ${icon('arrow-right', 17)}</a>
            <a class="btn btn-ghost btn-block" href="/cart">View bag</a>
          </div>`
        : ''
    }
  </div>`;
}

function renderCartDrawer(cart) {
  return `<div class="cart-drawer" id="cart-drawer" aria-hidden="true">${renderCartPanel(cart)}</div>`;
}

function renderNewsletter(site, { returnTo = '/', subscribed = false, minimal = false } = {}) {
  return `
  <section class="newsletter ${minimal ? 'newsletter-minimal' : ''}" id="newsletter" aria-labelledby="newsletter-title">
    <div class="newsletter-inner page-shell reveal">
      <div class="newsletter-copy">
        <span class="eyebrow eyebrow-gold">The Senfluve Letter</span>
        <h2 id="newsletter-title">A little fragrance, <em>now and then.</em></h2>
        <p>New scents, considered rituals and first access to small-batch releases — sent occasionally, never noisily.</p>
      </div>
      <div class="newsletter-form-wrap">
        ${
          subscribed
            ? `<div class="newsletter-success" role="status">${icon('check', 18)} <div><strong>You’re on the list.</strong><span>Look out for our next letter.</span></div></div>`
            : `<form class="newsletter-form" method="post" action="/newsletter" data-newsletter-form>
                <input type="hidden" name="return_to" value="${escapeHtml(returnTo)}">
                <label class="sr-only" for="newsletter-email">Email address</label>
                <input id="newsletter-email" name="email" type="email" placeholder="Your email address" autocomplete="email" required>
                <button type="submit" class="btn btn-gold">Subscribe ${icon('arrow-right', 17)}</button>
              </form>
              <p class="newsletter-note">By subscribing you agree to our <a href="/policies/privacy">Privacy Policy</a>. Unsubscribe at any time.</p>
              <div class="form-message" data-newsletter-message role="status" aria-live="polite"></div>`
        }
      </div>
    </div>
  </section>`;
}

function renderFooter({ site, discovery, minimalNewsletter = false }) {
  const year = new Date().getFullYear();
  const tel = String(site.contact_phone || '').replace(/[^\d+]/g, '');
  return `
  <footer class="site-footer">
    <div class="footer-top page-shell">
      <div class="footer-brand">
        <a class="wordmark wordmark-footer" href="/">SENFLUVE</a>
        <p class="footer-tagline">${escapeHtml(site.store_tagline)}</p>
        <p class="footer-blurb">Considered eau de parfum for the everyday and the unforgettable. Blended and bottled in Pune, India.</p>
        <p class="footer-blurb footer-demo-note">Demonstration storefront — products, prices, reviews and orders are sample data.</p>
        <div class="footer-contact">
          <a href="mailto:${escapeHtml(site.contact_email)}">${icon('mail', 15)} ${escapeHtml(site.contact_email)}</a>
          <a href="tel:${escapeHtml(tel)}">${icon('phone', 15)} ${escapeHtml(site.contact_phone)}</a>
        </div>
      </div>
      <div class="footer-col">
        <h3 class="footer-heading">Explore</h3>
        <ul>
          <li><a href="/shop">Shop all</a></li>
          <li><a href="/#bestsellers">Bestsellers</a></li>
          ${discovery ? `<li><a href="/product/${escapeHtml(discovery.slug)}">Discovery Set</a></li>` : ''}
          <li><a href="/shop?mood=Fresh">Fresh</a></li>
          <li><a href="/shop?mood=Woody">Woody</a></li>
          <li><a href="/shop?mood=Floral">Floral</a></li>
          <li><a href="/shop?mood=Warm">Warm</a></li>
          <li><a href="/about">Our story</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3 class="footer-heading">Help</h3>
        <ul>
          <li><a href="/contact">Contact us</a></li>
          <li><a href="/account">My account</a></li>
          <li><a href="/account#track">Track an order</a></li>
          <li><a href="/policies/shipping">Shipping</a></li>
          <li><a href="/policies/refund">Returns &amp; refunds</a></li>
          <li><a href="/cart">Your bag</a></li>
        </ul>
      </div>
      <div class="footer-col footer-col-legal">
        <h3 class="footer-heading">Visit &amp; policies</h3>
        <address class="footer-address">${escapeHtml(site.address)}</address>
        <ul>
          <li><a href="/policies/privacy">Privacy policy</a></li>
          <li><a href="/policies/terms">Terms of service</a></li>
          <li><a href="/policies/shipping">Shipping policy</a></li>
          <li><a href="/policies/refund">Refund policy</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom page-shell">
      <p>© ${year} Senfluve. All rights reserved.</p>
      <p class="footer-made">${icon('pin', 14)} Made with care in Pune, India</p>
      <div class="footer-payments" aria-label="Payment options">
        <span>Cash on Delivery</span><span>UPI</span>
      </div>
    </div>
  </footer>`;
}

function renderProductCard(product) {
  const variants = product.variants || [];
  const available = variants.find((v) => v.stock > 0) || variants[0];
  if (!available) return '';
  const soldOut = product.variants.every((v) => v.stock <= 0);
  const anyInStock = product.variants.some((v) => v.stock > 0);
  const switches = variants
    .map((variant) => {
      const isDefault = variant.id === available.id;
      const out = variant.stock <= 0;
      return `<button type="button" class="size-pill ${isDefault ? 'is-active' : ''}" data-variant-switch
        data-variant-id="${variant.id}" data-price="${variant.price}" data-label="${escapeHtml(variant.label)}"
        data-stock="${variant.stock}" aria-pressed="${isDefault}" ${out ? 'disabled' : ''}
        aria-label="${escapeHtml(variant.label)} — ${out ? 'Sold out' : formatINR(variant.price)}">${escapeHtml(variant.label)}</button>`;
    })
    .join('');
  const meta = [product.for_whom, product.mood].filter(Boolean).join(' · ');
  const badge = product.badge || (soldOut ? 'Sold out' : '');
  return `
  <article class="product-card reveal" data-product-card>
    <a class="product-card-media" href="/product/${escapeHtml(product.slug)}" aria-label="View ${escapeHtml(product.name)}">
      <img src="${escapeHtml(product.cover_image)}" alt="${escapeHtml(product.name)} eau de parfum — demo bottle" width="800" height="1000" loading="lazy" decoding="async">
      ${badge ? `<span class="product-badge ${soldOut ? 'product-badge-muted' : ''}">${escapeHtml(badge)}</span>` : ''}
      <span class="product-card-view">View scent ${icon('arrow-up-right', 15)}</span>
    </a>
    <div class="product-card-body">
      <div class="product-card-meta">
        <span class="product-card-category">${escapeHtml(meta || 'Discovery')}</span>
        ${product.review_count ? `<span class="product-card-rating">${icon('star', 12)} ${Number(product.rating).toFixed(1)} <span>(${product.review_count})</span></span>` : ''}
      </div>
      <h3 class="product-card-title"><a href="/product/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a></h3>
      <p class="product-card-tagline">${escapeHtml(product.tagline)}</p>
      <form class="product-card-form" method="post" action="/cart/add" data-add-form>
        <input type="hidden" name="variant_id" value="${available.id}" data-variant-input>
        <input type="hidden" name="quantity" value="1">
        <div class="size-switch" role="group" aria-label="Choose size for ${escapeHtml(product.name)}">${switches}</div>
        <div class="product-card-buy">
          <span class="product-card-price" data-card-price>${formatINR(available.price)}</span>
          <button type="submit" class="btn btn-primary btn-small" data-add-button ${anyInStock ? '' : 'disabled'}>${anyInStock ? 'Add to bag' : 'Sold out'}</button>
        </div>
      </form>
    </div>
  </article>`;
}

function renderHero({ site, slides }) {
  const safeSlides = slides && slides.length ? slides : [];
  if (!safeSlides.length) return '';
  const slideHtml = safeSlides
    .map((slide, index) => {
      const theme = ['ivory', 'dark', 'champagne'].includes(slide.theme) ? slide.theme : 'ivory';
      const bottleColor = slide.bottle_color || '#C9A96E';
      const hasImage = Boolean(slide.image);
      const stageStyle = hasImage ? ` style="--hero-image:url('${escapeHtml(slide.image)}')"` : '';
      return `
      <div class="hero-slide hero-theme-${theme} ${index === 0 ? 'is-active' : ''}" data-slide="${index}" aria-hidden="${index === 0 ? 'false' : 'true'}" ${index === 0 ? '' : 'inert'}>
        <div class="hero-copy">
          <span class="eyebrow">${escapeHtml(slide.eyebrow || '')}</span>
          <h1 class="hero-title">${escapeHtml(slide.title || '')} <em>${escapeHtml(slide.accent || '')}</em></h1>
          <p class="hero-subtitle">${escapeHtml(slide.subtitle || '')}</p>
          <div class="hero-actions">
            ${slide.primary_label ? `<a class="btn btn-primary" href="${escapeHtml(slide.primary_link || '/shop')}">${escapeHtml(slide.primary_label)} ${icon('arrow-right', 17)}</a>` : ''}
            ${slide.secondary_label ? `<a class="text-link text-link-arrow" href="${escapeHtml(slide.secondary_link || '/shop')}">${escapeHtml(slide.secondary_label)} ${icon('arrow-up-right', 15)}</a>` : ''}
          </div>
          <div class="hero-proof">
            <span>${icon('truck', 16)} Two sizes: 20 ml &amp; 50 ml</span>
            <span>${icon('pin', 16)} Blended in Pune, India</span>
          </div>
        </div>
        <div class="hero-stage ${hasImage ? 'has-image' : ''}"${stageStyle}>
          ${hasImage ? '' : `<div class="hero-arch" aria-hidden="true"></div><div class="hero-glow" aria-hidden="true"></div><div class="hero-ring" aria-hidden="true"></div>`}
          <span class="hero-stage-index" aria-hidden="true">0${index + 1}</span>
          <span class="hero-stage-caption" aria-hidden="true">Eau de parfum · ${escapeHtml(slide.eyebrow || 'Senfluve')}</span>
          <div class="hero-bottle-wrap">
            <div class="hero-bottle-float">${heroBottleSvg(bottleColor, `hero-${index}`, '50 ML', 'Demo 1')}</div>
          </div>
          <div class="hero-float-card" aria-hidden="true">
            <span class="hero-float-card-dot" style="background:${escapeHtml(bottleColor)}"></span>
            <span><small>Signature eau de parfum</small><strong>20 ml · ${formatINR(399)} &nbsp;/&nbsp; 50 ml · ${formatINR(699)}</strong></span>
          </div>
        </div>
      </div>`;
    })
    .join('');

  return `
  <section class="hero" data-hero aria-roledescription="carousel" aria-label="Senfluve highlights">
    <div class="hero-slides page-shell-wide" data-hero-slides>${slideHtml}</div>
    <div class="hero-controls page-shell-wide">
      <div class="hero-dots" role="tablist" aria-label="Choose a slide">
        ${safeSlides
          .map(
            (slide, index) =>
              `<button class="hero-dot ${index === 0 ? 'is-active' : ''}" type="button" role="tab" aria-selected="${index === 0}" aria-label="Slide ${index + 1}: ${escapeHtml(slide.eyebrow || slide.title || '')}" data-hero-dot="${index}"><span></span></button>`
          )
          .join('')}
      </div>
      <div class="hero-control-actions">
        <button class="hero-pause" type="button" data-hero-pause aria-label="Pause slideshow" aria-pressed="false">
          <span class="motion-icon-pause">${icon('pause', 13)}</span><span class="motion-icon-play">${icon('play', 13)}</span>
          <span class="hero-pause-label">Pause</span>
        </button>
        <button class="hero-arrow" type="button" data-hero-prev aria-label="Previous slide">${icon('arrow-left', 18)}</button>
        <button class="hero-arrow" type="button" data-hero-next aria-label="Next slide">${icon('arrow-right', 18)}</button>
      </div>
    </div>
  </section>`;
}

function renderProductMarquee(products, title = 'The Collection') {
  const list = products || [];
  if (!list.length) return '';
  const card = (product) => `
    <a class="marquee-product" href="/product/${escapeHtml(product.slug)}" ${product._dup ? 'tabindex="-1" aria-hidden="true"' : ''}>
      <span class="marquee-product-media" style="--tint:${escapeHtml(product.bottle_color)}">
        <img src="${escapeHtml(product.cover_image)}" alt="${product._dup ? '' : escapeHtml(product.name) + ' eau de parfum'}" width="800" height="1000" loading="lazy" decoding="async">
      </span>
      <span class="marquee-product-info">
        <span class="marquee-product-meta">${escapeHtml(product.mood || 'Discovery')} · ${escapeHtml(product.for_whom || 'Unisex')}</span>
        <strong>${escapeHtml(product.name)}</strong>
        <small>From ${formatINR(product.min_price)}</small>
      </span>
    </a>`;
  const group = list.map(card).join('');
  const dupGroup = list.map((p) => card({ ...p, _dup: true })).join('');
  return `
  <section class="collection-marquee" aria-labelledby="marquee-title" data-motion-region>
    <div class="page-shell marquee-head">
      <div>
        <span class="eyebrow">The full edit</span>
        <h2 id="marquee-title" class="section-title">${escapeHtml(title)}</h2>
      </div>
      <div class="marquee-head-side">
        <p>Ten eau de parfums. Two sizes. One considered collection.</p>
        <button class="marquee-toggle" type="button" data-motion-toggle aria-label="Pause collection strip" aria-pressed="false">
          <span class="motion-icon-pause">${icon('pause', 11)}</span><span class="motion-icon-play">${icon('play', 11)}</span>
          <span class="marquee-toggle-label">Pause</span>
        </button>
      </div>
    </div>
    <div class="marquee-viewport">
      <div class="product-marquee-track marquee-track">
        <div class="marquee-group product-marquee-group">${group}</div>
        <div class="marquee-group product-marquee-group" aria-hidden="true">${dupGroup}</div>
      </div>
    </div>
  </section>`;
}

function pageShell({
  title,
  description,
  body,
  page = 'page',
  active = '',
  site,
  cart,
  user,
  discovery = null,
  jsonLd = null,
  hideNewsletter = false,
  hideFooter = false,
  newsletterSubscribed = false,
  newsletterReturnTo = '',
  bodyClass = '',
  canonicalPath = '',
  noindex = false,
}) {
  const fullTitle = title ? `${title} — Senfluve` : 'Senfluve — Eau de parfum, made in Pune';
  const metaDescription =
    description ||
    'Senfluve creates considered eau de parfum in 20 ml and 50 ml, blended and bottled in Pune, India. Discover a scent for every mood.';
  const siteBase = String((site && site.url) || '').replace(/\/+$/, '');
  const canonical = canonicalPath && siteBase ? `${siteBase}${canonicalPath}` : '';
  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}">
  <meta name="theme-color" content="#FBF8F2">
  ${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
  ${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ''}
  ${canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}">` : ''}
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(metaDescription)}">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/svg+xml" href="/assets/images/favicon.svg">
  <link rel="preload" href="/assets/fonts/dm-sans-normal-8ca1b7.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/cormorant-garamond-normal-2fed1d.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/fonts.css">
  <link rel="stylesheet" href="/assets/css/store.css">
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="page-${escapeHtml(page)} ${bodyClass}" data-page="${escapeHtml(page)}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${renderAnnouncementBar(site.announcements)}
  ${renderHeader({ site, cart, user, active })}
  <main id="main" tabindex="-1">${body}</main>
  ${hideNewsletter ? '' : renderNewsletter(site, { returnTo: newsletterReturnTo || canonicalPath || '/', subscribed: newsletterSubscribed })}
  ${hideFooter ? '' : renderFooter({ site, discovery })}
  ${renderMobileMenu({ site, user, discovery })}
  ${renderSearchOverlay()}
  ${renderCartDrawer(cart)}
  <div class="toast-region" data-toast-region aria-live="polite" aria-atomic="true"></div>
  <script src="/assets/js/store.js" defer></script>
</body>
</html>`;
}

module.exports = {
  icon,
  stars,
  renderAnnouncementBar,
  renderHeader,
  renderMobileMenu,
  renderSearchOverlay,
  renderCartPanel,
  renderCartDrawer,
  renderNewsletter,
  renderFooter,
  renderProductCard,
  renderHero,
  renderProductMarquee,
  pageShell,
};
