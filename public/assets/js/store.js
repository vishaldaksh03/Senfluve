'use strict';

(function () {
  const doc = document;
  const root = doc.documentElement;
  root.classList.add('js');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, scope = doc) => scope.querySelector(selector);
  const $$ = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));

  const ICON_CHECK = '<svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 6.5"/></svg>';
  const ICON_CLOSE = '<svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const ICON_ARROW = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatINR(value) {
    return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  /* ───────── toast ───────── */
  function toast(message, type = 'success') {
    if (!message) return;
    let region = $('[data-toast-region]');
    if (!region) {
      region = doc.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('data-toast-region', '');
      region.setAttribute('aria-live', 'polite');
      doc.body.appendChild(region);
    }
    const el = doc.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' is-error' : '');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = (type === 'error' ? ICON_CLOSE : ICON_CHECK) + '<span>' + escapeHtml(message) + '</span>';
    region.appendChild(el);
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 300);
    }, 3600);
  }

  /* ───────── header state ───────── */
  const header = $('#site-header');
  function onScrollHeader() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ───────── reveal on scroll ───────── */
  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
    );
    items.forEach((item) => observer.observe(item));
  }

  /* ───────── marquee toggles ───────── */
  function setMotionState(btn, paused) {
    const region = btn.closest('[data-motion-region]');
    btn.setAttribute('aria-pressed', String(paused));
    if (region) region.classList.toggle('is-paused', paused);
    const label = btn.querySelector('.marquee-toggle-label');
    if (label) label.textContent = paused ? 'Play' : 'Pause';
    const aria = btn.getAttribute('aria-label') || '';
    if (/^Pause /.test(aria)) btn.setAttribute('aria-label', aria.replace(/^Pause /, paused ? 'Play ' : 'Pause '));
    else if (/^Play /.test(aria)) btn.setAttribute('aria-label', aria.replace(/^Play /, paused ? 'Play ' : 'Pause '));
    else btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  }

  function initMotionToggles() {
    $$('[data-motion-toggle]').forEach((btn) => {
      if (reducedMotion) {
        btn.disabled = true;
        btn.setAttribute('aria-pressed', 'true');
        const region = btn.closest('[data-motion-region]');
        if (region) region.classList.add('is-paused');
        return;
      }
      btn.addEventListener('click', () => {
        const paused = btn.getAttribute('aria-pressed') === 'true';
        setMotionState(btn, !paused);
      });
    });
  }

  /* ───────── cart drawer ───────── */
  let cartReturnFocus = null;

  function getDrawer() {
    return doc.getElementById('cart-drawer');
  }

  function setCountBadges(count) {
    $$('[data-cart-count]').forEach((badge) => {
      badge.textContent = String(count);
      badge.hidden = count === 0;
    });
    const openBtn = $('[data-cart-open]');
    if (openBtn) {
      const label = count === 1 ? '1 item' : `${count} items`;
      openBtn.setAttribute('aria-label', `Open bag, ${label}`);
    }
  }

  function applyDrawerHtml(html) {
    const current = getDrawer();
    if (!current || !html) return current;
    current.outerHTML = html;
    const fresh = getDrawer();
    if (fresh && fresh.getAttribute('aria-hidden') !== 'false') {
      fresh.setAttribute('inert', '');
    }
    return fresh;
  }

  // Slide-in panels sit off-screen while they animate in, and browsers refuse to focus
  // off-screen elements. Retry until the target takes focus (or the user interacts).
  function focusWhenLanded(container, target) {
    if (!container || !target) return;
    const attempt = () => {
      if (!container.classList.contains('is-open')) return 'stop';
      if (doc.activeElement === target) return 'done';
      if (container.contains(doc.activeElement)) return 'stop';
      target.focus({ preventScroll: true });
      return doc.activeElement === target ? 'done' : 'retry';
    };
    if (attempt() !== 'retry') return;
    let tries = 0;
    const tick = () => {
      const state = attempt();
      if (state !== 'retry' || tries >= 26) {
        container.removeEventListener('transitionend', tick);
        return;
      }
      tries += 1;
      window.setTimeout(() => {
        if (container.classList.contains('is-open')) tick();
      }, 35);
    };
    container.addEventListener('transitionend', tick);
    window.setTimeout(tick, 40);
    window.setTimeout(() => container.removeEventListener('transitionend', tick), 2500);
  }

  function openDrawer(trigger, preserveReturn = false) {
    const drawer = getDrawer();
    if (!drawer) return;
    const alreadyOpen = drawer.classList.contains('is-open');
    if (!alreadyOpen) {
      if (!preserveReturn) {
        cartReturnFocus = trigger && typeof trigger.focus === 'function' ? trigger : doc.activeElement;
      }
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      drawer.removeAttribute('inert');
      doc.body.classList.add('drawer-open');
      focusWhenLanded(drawer, drawer.querySelector('[data-cart-close]'));
    }
  }

  function closeDrawer() {
    const drawer = getDrawer();
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
    doc.body.classList.remove('drawer-open');
    const returnTo = cartReturnFocus;
    cartReturnFocus = null;
    if (returnTo && doc.contains(returnTo) && typeof returnTo.focus === 'function') {
      window.setTimeout(() => returnTo.focus({ preventScroll: true }), 30);
    }
  }

  function buildFormBody(form, submitter) {
    const params = new URLSearchParams();
    const data = submitter ? new FormData(form, submitter) : new FormData(form);
    for (const [key, value] of data.entries()) {
      if (typeof value === 'string') params.append(key, value);
    }
    return params;
  }

  async function postForm(url, params) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'X-Requested-With': 'fetch',
      },
      credentials: 'same-origin',
      body: params.toString(),
    });
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = { ok: false, error: 'Something went wrong. Please try again.' };
    }
    return { response, data };
  }

  function setLoading(button, loading) {
    if (!button) return;
    if (loading) {
      button.dataset.wasDisabled = button.disabled ? '1' : '';
      button.classList.add('is-loading');
      button.setAttribute('aria-busy', 'true');
    } else {
      button.classList.remove('is-loading');
      button.removeAttribute('aria-busy');
    }
  }

  async function submitAddToCart(form, submitter) {
    if (!form) return;
    const button = submitter || form.querySelector('button[type="submit"]');
    if (button && button.disabled) return;
    const params = buildFormBody(form, submitter);
    const wantsBuyNow = params.get('buy_now') === '1';
    setLoading(button, true);
    const status = form.querySelector('[data-product-status]') || $('[data-product-status]');
    if (status) status.textContent = '';
    try {
      const { response, data } = await postForm(form.getAttribute('action') || '/cart/add', params);
      if (response.ok && data.ok) {
        const wasOpen = Boolean(getDrawer() && getDrawer().classList.contains('is-open'));
        applyDrawerHtml(data.drawerHtml);
        if (data.cart) setCountBadges(data.cart.count);
        if (wantsBuyNow) {
          window.location.href = '/checkout';
          return;
        }
        openDrawer(wasOpen ? null : button, wasOpen);
        if (wasOpen) {
          const drawer = getDrawer();
          const closeBtn = drawer && drawer.querySelector('[data-cart-close]');
          if (closeBtn) closeBtn.focus({ preventScroll: true });
        }
        toast(data.message || 'Added to your bag.');
      } else {
        const message = data.error || 'Could not add that to your bag.';
        if (status) status.textContent = message;
        toast(message, 'error');
      }
    } catch {
      const message = 'We couldn’t reach the store. Please check your connection and try again.';
      if (status) status.textContent = message;
      toast(message, 'error');
    } finally {
      setLoading(button, false);
    }
  }

  async function submitCartChange(form, submitter) {
    if (!form) return;
    const button = submitter || form.querySelector('button[type="submit"]');
    if (button && button.disabled) return;
    const params = buildFormBody(form, submitter);
    setLoading(button, true);
    try {
      const { response, data } = await postForm(form.getAttribute('action'), params);
      if (response.ok && data.ok) {
        const drawerOpen = Boolean(getDrawer() && getDrawer().classList.contains('is-open'));
        applyDrawerHtml(data.drawerHtml);
        if (data.cart) setCountBadges(data.cart.count);
        if (doc.body.dataset.page === 'cart') {
          window.location.reload();
          return;
        }
        if (drawerOpen) {
          // A fresh drawer partial arrives closed; reopen it in place and keep the original return focus.
          openDrawer(null, true);
          const closeBtn = getDrawer() && getDrawer().querySelector('[data-cart-close]');
          if (closeBtn) closeBtn.focus({ preventScroll: true });
        }
        if (form.getAttribute('action') === '/cart/remove') toast(data.message || 'Item removed.');
      } else {
        toast(data.error || 'Could not update your bag.', 'error');
      }
    } catch {
      toast('We couldn’t reach the store. Please try again.', 'error');
    } finally {
      setLoading(button, false);
    }
  }

  /* ───────── product cards & product page ───────── */
  function initProductCards() {
    doc.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-variant-switch]');
      if (!btn) return;
      const form = btn.closest('form');
      if (!form) return;
      $$('[data-variant-switch]', form).forEach((pill) => {
        const active = pill === btn;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', String(active));
      });
      const input = form.querySelector('[data-variant-input]');
      if (input) input.value = btn.dataset.variantId;
      const price = form.querySelector('[data-card-price]');
      if (price) price.textContent = formatINR(btn.dataset.price);
      const addBtn = form.querySelector('[data-add-button]');
      const inStock = Number(btn.dataset.stock) > 0;
      if (addBtn) {
        addBtn.disabled = !inStock;
        addBtn.textContent = inStock ? 'Add to bag' : 'Sold out';
      }
    });
  }

  function parsePrice(text) {
    return Number(String(text || '').replace(/[^\d]/g, '')) || 0;
  }

  function initProductPage() {
    const page = $('[data-product-page]');
    if (!page) return;
    const form = $('[data-product-form]', page);
    if (!form) return;
    const variantInput = $('[data-variant-input]', form);
    const priceEl = $('[data-product-price]', page);
    const stockEl = $('[data-product-stock]', page);
    const mainAdd = $('[data-main-add]', form);
    const buyNow = $('[data-buy-now]', form);
    // The sticky mobile bar is rendered after the product sections, outside [data-product-page].
    const stickyAdd = $('[data-sticky-add]');
    const stickyMeta = $('[data-sticky-meta]');
    const stickyBar = $('[data-sticky-atc]');

    function currentStock() {
      const active = $('[data-product-size].is-active', form);
      return active ? Number(active.dataset.stock) : 0;
    }

    function clampQty() {
      const input = $('[data-qty-input]', form);
      if (!input) return;
      const max = Math.max(1, Math.min(10, Number(input.max) || 10));
      let value = Math.floor(Number(input.value) || 1);
      value = Math.min(max, Math.max(1, value));
      input.value = String(value);
    }

    function syncButtons() {
      const active = $('[data-product-size].is-active', form);
      const stock = active ? Number(active.dataset.stock) : 0;
      const inStock = stock > 0;
      const text = inStock ? 'Add to bag' : 'Sold out';
      if (mainAdd) {
        mainAdd.disabled = !inStock;
        mainAdd.textContent = text;
      }
      if (buyNow) buyNow.disabled = !inStock;
      if (stickyAdd) {
        stickyAdd.disabled = !inStock;
        stickyAdd.textContent = text;
      }
    }

    $$('[data-product-size]', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        $$('[data-product-size]', form).forEach((option) => {
          const active = option === btn;
          option.classList.toggle('is-active', active);
          option.setAttribute('aria-pressed', String(active));
        });
        const label = btn.dataset.label || '';
        const stock = Number(btn.dataset.stock) || 0;
        if (variantInput) variantInput.value = btn.dataset.variantId;
        if (priceEl) priceEl.textContent = formatINR(btn.dataset.price);
        if (stickyMeta) stickyMeta.textContent = `${label} · ${formatINR(btn.dataset.price)}`;
        if (stockEl) {
          stockEl.classList.remove('is-low', 'is-out');
          if (stock <= 0) {
            stockEl.textContent = 'Sold out in this size';
            stockEl.classList.add('is-out');
          } else if (stock <= 8) {
            stockEl.textContent = `Only ${stock} left in ${label}`;
            stockEl.classList.add('is-low');
          } else {
            stockEl.textContent = `In stock · ${label}`;
          }
        }
        const qtyInput = $('[data-qty-input]', form);
        if (qtyInput) {
          qtyInput.max = String(Math.max(1, Math.min(10, stock || 1)));
          clampQty();
        }
        syncButtons();
        const hint = form.querySelector('.form-label-row .form-hint');
        if (hint) hint.textContent = label;
      });
    });

    const qtyInput = $('[data-qty-input]', form);
    if (qtyInput) {
      qtyInput.addEventListener('change', clampQty);
      qtyInput.addEventListener('blur', clampQty);
      qtyInput.addEventListener('input', () => {
        const val = Number(qtyInput.value);
        const max = Number(qtyInput.max) || 10;
        if (Number.isFinite(val) && val > max) qtyInput.value = String(max);
      });
    }
    $$('[data-qty-minus]', form).forEach((btn) =>
      btn.addEventListener('click', () => {
        if (!qtyInput) return;
        qtyInput.value = String(Math.max(1, (Math.floor(Number(qtyInput.value)) || 1) - 1));
      })
    );
    $$('[data-qty-plus]', form).forEach((btn) =>
      btn.addEventListener('click', () => {
        if (!qtyInput) return;
        const max = Math.max(1, Math.min(10, Number(qtyInput.max) || 10));
        qtyInput.value = String(Math.min(max, (Math.floor(Number(qtyInput.value)) || 1) + 1));
      })
    );

    if (stickyAdd) {
      stickyAdd.addEventListener('click', () => {
        if (stickyAdd.disabled) return;
        submitAddToCart(form, mainAdd);
      });
    }

    /* gallery */
    const mainImg = $('[data-gallery-main]', page);
    const indexEl = $('[data-gallery-index]', page);
    $$('[data-gallery-thumb]', page).forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (!mainImg) return;
        mainImg.src = thumb.dataset.src;
        const idx = Number(thumb.dataset.index) || 0;
        mainImg.alt = `${page.dataset.productName || 'Product'} — demo product image ${idx + 1}`;
        if (indexEl) indexEl.textContent = String(idx + 1);
        $$('[data-gallery-thumb]', page).forEach((item) => {
          const active = item === thumb;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
      });
    });

    /* sticky mobile add bar */
    initStickyAtc(form, stickyBar);
  }

  function initStickyAtc(form, stickyBar) {
    if (!form || !stickyBar) return;
    const footer = $('.site-footer');
    let formVisible = true;
    let footerVisible = false;

    function refresh() {
      if (window.innerWidth >= 1024) {
        stickyBar.hidden = true;
        doc.body.classList.remove('has-sticky-atc');
        return;
      }
      const past = window.scrollY > 180;
      const show = !formVisible && !footerVisible && past;
      stickyBar.hidden = !show;
      doc.body.classList.toggle('has-sticky-atc', show);
    }

    if ('IntersectionObserver' in window) {
      const formObserver = new IntersectionObserver(
        (entries) => {
          formVisible = entries[0].isIntersecting;
          refresh();
        },
        { threshold: 0 }
      );
      formObserver.observe(form);
      if (footer) {
        const footerObserver = new IntersectionObserver(
          (entries) => {
            footerVisible = entries[0].isIntersecting;
            refresh();
          },
          { threshold: 0 }
        );
        footerObserver.observe(footer);
      }
    }
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
    refresh();
  }

  /* ───────── hero slideshow ───────── */
  function initHero() {
    const hero = $('[data-hero]');
    if (!hero) return;
    const slides = $$('.hero-slide', hero);
    const dots = $$('[data-hero-dot]', hero);
    const controls = $('.hero-controls', hero);
    const pauseBtn = $('[data-hero-pause]', hero);
    if (slides.length < 2) {
      if (pauseBtn) pauseBtn.hidden = true;
      return;
    }
    const INTERVAL = 6000;
    let index = 0;
    let timer = null;
    let held = false;
    let userPaused = reducedMotion;

    function updatePauseButton() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
      const label = $('.hero-pause-label', pauseBtn);
      if (label) label.textContent = userPaused ? 'Play' : 'Pause';
    }

    function stop() {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function canRun() {
      return slides.length > 1 && !userPaused && !held && !doc.hidden;
    }

    function schedule() {
      stop();
      if (!canRun()) return;
      timer = window.setTimeout(() => {
        show(index + 1);
        schedule();
      }, INTERVAL);
    }

    function show(next) {
      const total = slides.length;
      index = ((next % total) + total) % total;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
        if (active) slide.removeAttribute('inert');
        else slide.setAttribute('inert', '');
      });
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
        dot.tabIndex = active ? 0 : -1;
      });
    }

    function manualShow(next) {
      show(next);
      schedule();
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => manualShow(Number(dot.dataset.heroDot) || 0));
    });
    const prev = $('[data-hero-prev]', hero);
    const next = $('[data-hero-next]', hero);
    if (prev) prev.addEventListener('click', () => manualShow(index - 1));
    if (next) next.addEventListener('click', () => manualShow(index + 1));

    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        userPaused = !userPaused;
        updatePauseButton();
        schedule();
      });
    }

    // Autoplay pauses only while a pointer or keyboard focus is over the controls.
    if (controls) {
      controls.addEventListener('mouseenter', () => {
        held = true;
        stop();
      });
      controls.addEventListener('mouseleave', () => {
        held = false;
        schedule();
      });
      controls.addEventListener('focusin', () => {
        held = true;
        stop();
      });
      controls.addEventListener('focusout', (event) => {
        if (!controls.contains(event.relatedTarget)) {
          held = false;
          schedule();
        }
      });
    }

    // Keyboard arrows on the tablist.
    const dotsWrap = $('.hero-dots', hero);
    if (dotsWrap) {
      dotsWrap.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          const dir = event.key === 'ArrowRight' ? 1 : -1;
          manualShow(index + dir);
          if (dots[index]) dots[index].focus();
        }
      });
    }

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) stop();
      else schedule();
    });

    updatePauseButton();
    show(0);
    schedule();
  }

  /* ───────── overlays: menu, search, focus trap ───────── */
  const overlayState = { menu: false, search: false };

  function focusableIn(container) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container
    ).filter((el) => el.offsetParent !== null || el === doc.activeElement);
  }

  function trapFocus(container, event) {
    if (!container) return;
    const items = focusableIn(container);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* mobile menu */
  let menuReturnFocus = null;
  function openMenu(trigger) {
    const menu = doc.getElementById('mobile-menu');
    if (!menu) return;
    menuReturnFocus = trigger || doc.activeElement;
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('menu-open');
    overlayState.menu = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    // Use the button: the first [data-menu-close] in the menu is the non-focusable backdrop.
    focusWhenLanded(menu, menu.querySelector('button[data-menu-close]'));
  }

  function closeMenu() {
    const menu = doc.getElementById('mobile-menu');
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('menu-open');
    overlayState.menu = false;
    const openBtn = $('[data-menu-open]');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    const target = menuReturnFocus || openBtn;
    menuReturnFocus = null;
    if (target && doc.contains(target)) window.setTimeout(() => target.focus({ preventScroll: true }), 30);
  }

  /* search overlay */
  let searchReturnFocus = null;
  let searchTimer = null;
  let searchAbort = null;
  let quickHtml = '';

  function renderSearchResults(query, products, error) {
    const results = $('[data-search-results]');
    if (!results) return;
    if (error) {
      results.innerHTML = '<p class="search-empty">Search is unavailable right now. Please try again in a moment.</p>';
      return;
    }
    if (!products.length) {
      results.innerHTML = `<p class="search-empty">No fragrances matched “${escapeHtml(query)}”. Try “fresh”, “woody”, “floral” or “warm” — or <a href="/shop">browse the full collection</a>.</p>`;
      return;
    }
    results.innerHTML = products
      .map(
        (product) => `
        <a class="search-result" href="/product/${encodeURIComponent(product.slug)}">
          <img src="${escapeHtml(product.image)}" alt="" width="52" height="65" loading="lazy">
          <span>
            <strong>${escapeHtml(product.name)}</strong>
            <small>${escapeHtml(product.tagline || '')}</small>
          </span>
          <span class="search-result-price">From ${escapeHtml(product.price_label)}</span>
          ${ICON_ARROW}
        </a>`
      )
      .join('');
  }

  function runSearch(query) {
    if (searchAbort) searchAbort.abort();
    const results = $('[data-search-results]');
    if (!query) {
      if (results) results.innerHTML = quickHtml;
      return;
    }
    results.innerHTML = '<p class="search-empty">Searching the collection…</p>';
    const controller = new AbortController();
    searchAbort = controller;
    fetch(`/api/search?q=${encodeURIComponent(query)}`, { headers: { Accept: 'application/json' }, signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Search failed');
        return response.json();
      })
      .then((data) => renderSearchResults(query, data.products || []))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        renderSearchResults(query, [], true);
      });
  }

  function openSearch(trigger) {
    const overlay = doc.getElementById('search-overlay');
    if (!overlay) return;
    searchReturnFocus = trigger || doc.activeElement;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('search-open');
    overlayState.search = true;
    focusWhenLanded(overlay, $('[data-search-input]', overlay));
  }

  function closeSearch() {
    const overlay = doc.getElementById('search-overlay');
    if (!overlay || !overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('search-open');
    overlayState.search = false;
    const target = searchReturnFocus || $('[data-search-open]');
    searchReturnFocus = null;
    if (target && doc.contains(target)) window.setTimeout(() => target.focus({ preventScroll: true }), 30);
  }

  function initOverlays() {
    const searchOverlay = doc.getElementById('search-overlay');
    const results = $('[data-search-results]', searchOverlay || doc);
    if (results) quickHtml = results.innerHTML;

    doc.addEventListener('click', (event) => {
      const openMenuBtn = event.target.closest('[data-menu-open]');
      if (openMenuBtn) {
        event.preventDefault();
        openMenu(openMenuBtn);
        return;
      }
      if (event.target.closest('[data-menu-close]')) {
        closeMenu();
        return;
      }
      const searchOpen = event.target.closest('[data-search-open]');
      if (searchOpen) {
        event.preventDefault();
        openSearch(searchOpen);
        return;
      }
      if (event.target.closest('[data-search-close]')) {
        closeSearch();
        return;
      }
      const cartOpen = event.target.closest('[data-cart-open]');
      if (cartOpen) {
        event.preventDefault();
        openDrawer(cartOpen);
        return;
      }
      if (event.target.closest('[data-cart-close]')) {
        closeDrawer();
        return;
      }
      // Click on a mobile menu link should close it before navigation.
      if (overlayState.menu && event.target.closest('#mobile-menu a[href]')) closeMenu();
    });

    // Clicking the dimmed backdrop outside the drawer panel closes it.
    doc.addEventListener('mousedown', (event) => {
      const drawer = getDrawer();
      if (!drawer || !drawer.classList.contains('is-open')) return;
      if (event.target === drawer) closeDrawer();
    });

    const searchInput = $('[data-search-input]');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim();
        window.clearTimeout(searchTimer);
        if (!query) {
          runSearch('');
          return;
        }
        searchTimer = window.setTimeout(() => runSearch(query), 180);
      });
      searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          // Let the form submit to /search for a full results page.
          window.clearTimeout(searchTimer);
        }
      });
    }

    doc.addEventListener('keydown', (event) => {
      const drawer = getDrawer();
      if (event.key === 'Escape') {
        if (drawer && drawer.classList.contains('is-open')) {
          closeDrawer();
        } else if (overlayState.search) {
          closeSearch();
        } else if (overlayState.menu) {
          closeMenu();
        }
        return;
      }
      if (event.key === 'Tab') {
        if (drawer && drawer.classList.contains('is-open')) {
          trapFocus(drawer, event);
        } else if (overlayState.search) {
          trapFocus($('.search-panel', searchOverlay), event);
        } else if (overlayState.menu) {
          trapFocus($('.mobile-menu-panel'), event);
        }
      }
    });
  }

  /* ───────── form submit delegation for AJAX ───────── */
  function initFormHandlers() {
    doc.addEventListener('submit', (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const submitter = event.submitter || null;

      if (form.matches('[data-add-form]')) {
        event.preventDefault();
        submitAddToCart(form, submitter);
        return;
      }
      if (form.matches('[data-cart-form]')) {
        event.preventDefault();
        submitCartChange(form, submitter);
        return;
      }
      if (form.matches('[data-newsletter-form]')) {
        event.preventDefault();
        submitNewsletter(form, submitter);
        return;
      }
      if (form.matches('[data-contact-form]')) {
        event.preventDefault();
        submitContact(form, submitter);
      }
    });

    // Sort select auto-submits; the Apply button still works without JS.
    $$('[data-sort-select]').forEach((select) => {
      select.addEventListener('change', () => {
        const form = select.closest('form');
        if (form) form.submit();
      });
    });

    // Mobile shop filter toggle.
    const filterToggle = $('[data-filter-toggle]');
    const filters = doc.getElementById('shop-filters');
    if (filterToggle && filters) {
      filterToggle.addEventListener('click', () => {
        const open = filters.classList.toggle('is-open');
        filterToggle.setAttribute('aria-expanded', String(open));
      });
    }
  }

  async function submitNewsletter(form, submitter) {
    const wrap = form.closest('.newsletter-form-wrap');
    const messageEl = wrap ? $('[data-newsletter-message]', wrap) : null;
    const button = submitter || form.querySelector('button[type="submit"]');
    const params = buildFormBody(form, submitter);
    setLoading(button, true);
    try {
      const { response, data } = await postForm(form.getAttribute('action') || '/newsletter', params);
      if (response.ok && data.ok) {
        const success = doc.createElement('div');
        success.className = 'newsletter-success';
        success.setAttribute('role', 'status');
        success.innerHTML = `${ICON_CHECK}<div><strong>You’re on the list.</strong><span>${escapeHtml(data.message || 'Look out for our next letter.')}</span></div>`;
        form.replaceWith(success);
        if (messageEl) {
          messageEl.className = 'form-message is-success';
          messageEl.textContent = '';
        }
        toast('Subscribed to the Senfluve Letter.');
      } else if (messageEl) {
        messageEl.className = 'form-message is-error';
        messageEl.textContent = data.error || 'Please enter a valid email address.';
      }
    } catch {
      if (messageEl) {
        messageEl.className = 'form-message is-error';
        messageEl.textContent = 'We couldn’t reach the store. Please try again.';
      }
    } finally {
      setLoading(button, false);
    }
  }

  async function submitContact(form, submitter) {
    const card = form.closest('.contact-form-card') || form.parentElement;
    const button = submitter || form.querySelector('button[type="submit"]');
    const params = buildFormBody(form, submitter);
    const oldStatus = $('[data-contact-status]', form);
    if (oldStatus) oldStatus.textContent = '';

    // clear previous errors
    $$('.field-error', form).forEach((el) => el.remove());
    $$('[aria-invalid]', form).forEach((el) => {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
    const oldAlert = card.querySelector('.contact-ajax-alert');
    if (oldAlert) oldAlert.remove();

    setLoading(button, true);
    try {
      const { response, data } = await postForm(form.getAttribute('action') || '/contact', params);
      if (response.ok && data.ok) {
        const eyebrow = card.querySelector('.eyebrow');
        const title = card.querySelector('.contact-form-title');
        card.innerHTML =
          (eyebrow ? eyebrow.outerHTML : '') +
          (title ? title.outerHTML : '<h2 class="contact-form-title">How can we help?</h2>') +
          `<div class="form-alert form-alert-success" role="status">${ICON_CHECK}<div><strong>Thank you — your message is with us.</strong><span>${escapeHtml(data.message || 'We’ll reply by email.')}</span></div></div>` +
          '<p class="account-card-lead">Need to send something else? <button type="button" class="text-link" data-contact-reset>Send another message</button></p>';
        return;
      }
      const errors = data.errors || {};
      const alert = doc.createElement('div');
      alert.className = 'form-alert form-alert-error contact-ajax-alert';
      alert.setAttribute('role', 'alert');
      alert.innerHTML = `${ICON_CLOSE}<div><strong>Please check the highlighted fields.</strong><span>${escapeHtml(data.error || 'Your message has not been sent yet.')}</span></div>`;
      const titleEl = card.querySelector('.contact-form-title');
      if (titleEl) titleEl.insertAdjacentElement('afterend', alert);
      else card.prepend(alert);
      let firstInvalid = null;
      for (const [key, message] of Object.entries(errors)) {
        if (key === '_form') continue;
        const field = form.querySelector(`[name="${key}"]`);
        if (!field) continue;
        const id = `err-${key}`;
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', id);
        const err = doc.createElement('p');
        err.className = 'field-error';
        err.id = id;
        err.textContent = message;
        field.insertAdjacentElement('afterend', err);
        if (!firstInvalid) firstInvalid = field;
      }
      if (firstInvalid) firstInvalid.focus({ preventScroll: false });
      else alert.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    } catch {
      const alert = doc.createElement('div');
      alert.className = 'form-alert form-alert-error contact-ajax-alert';
      alert.setAttribute('role', 'alert');
      alert.innerHTML = `${ICON_CLOSE}<div><strong>We couldn’t send your message.</strong><span>Please check your connection and try again.</span></div>`;
      const titleEl = card.querySelector('.contact-form-title');
      if (titleEl) titleEl.insertAdjacentElement('afterend', alert);
      else card.prepend(alert);
    } finally {
      setLoading(button, false);
    }
  }

  /* contact reset (delegated) */
  doc.addEventListener('click', (event) => {
    if (event.target.closest('[data-contact-reset]')) window.location.reload();
  });

  /* ───────── mobile menu link close (bubbling) ───────── */
  doc.addEventListener('click', (event) => {
    if (overlayState.menu && event.target.closest('#mobile-menu a[href]')) closeMenu();
  });

  /* ───────── init ───────── */
  initReveal();
  initMotionToggles();
  initProductCards();
  initProductPage();
  initHero();
  initOverlays();
  initFormHandlers();

  function primeDrawer() {
    const drawer = getDrawer();
    if (drawer && !drawer.classList.contains('is-open')) {
      drawer.setAttribute('aria-hidden', 'true');
      drawer.setAttribute('inert', '');
    }
  }
  primeDrawer();
})();
