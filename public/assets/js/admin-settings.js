/* Senfluve Admin — store settings, search page and not-found */
(function () {
  'use strict';
  const Admin = window.Admin;
  const { $, $$, escapeHtml, fmtINR, fmtNum, titleCase } = Admin.utils;
  const { icon, pageHead, emptyState, confirm, toast, api } = Admin;

  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const THEMES = ['ivory', 'dark', 'champagne'];

  const DEFAULT_SLIDE = {
    eyebrow: '',
    title: '',
    accent: '',
    subtitle: '',
    primary_label: 'Shop the collection',
    primary_link: '/shop',
    secondary_label: '',
    secondary_link: '',
    theme: 'ivory',
    bottle_color: '#C9A96E',
    image: '',
  };

  /* ═══════════════════════════════════════════════════════════════════
     SETTINGS
     ═══════════════════════════════════════════════════════════════════ */

  function announcementRowHtml(value, uid) {
    return `
      <div class="announcement-row" data-announcement-row>
        <label class="sr-only" for="ann-${uid}">Announcement message</label>
        <input class="input" id="ann-${uid}" type="text" maxlength="80" data-announcement-input placeholder="e.g. Free shipping over ₹699" value="${escapeHtml(value || '')}">
        <button type="button" class="btn btn-ghost btn-icon" data-remove-announcement aria-label="Remove announcement" title="Remove announcement">${icon('x', 16)}</button>
      </div>`;
  }

  function slideSummaryText(slide, index) {
    const title = String(slide.title || '').trim() || String(slide.eyebrow || '').trim() || 'Untitled slide';
    const accent = String(slide.accent || '').trim();
    return `Slide ${index + 1} · ${title}${accent ? ' ' + accent : ''}`;
  }

  function slideCardHtml(slide, index, uid, open = false) {
    const s = { ...DEFAULT_SLIDE, ...slide };
    const color = HEX_RE.test(s.bottle_color || '') ? s.bottle_color : '#C9A96E';
    const theme = THEMES.includes(s.theme) ? s.theme : 'ivory';
    const fid = (field) => `slide-${uid}-${field}`;
    return `
      <details class="slide-card" data-slide-card data-uid="${uid}" ${open ? 'open' : ''}>
        <summary>
          <span class="slide-swatch" data-slide-swatch style="background:${escapeHtml(color)}" aria-hidden="true"></span>
          <span class="slide-summary-title" data-slide-summary>${escapeHtml(slideSummaryText(s, index))}</span>
          <span class="slide-preview" data-slide-theme-preview>${escapeHtml(titleCase(theme))}</span>
          ${icon('chevron-down', 16, 'slide-chevron')}
        </summary>
        <div class="slide-body">
          <div class="form-grid form-grid-2">
            <div class="field">
              <label for="${fid('eyebrow')}">Eyebrow <span class="opt">optional</span></label>
              <input class="input" id="${fid('eyebrow')}" type="text" maxlength="60" data-slide-field="eyebrow" placeholder="e.g. The Signature Edit" value="${escapeHtml(s.eyebrow)}">
            </div>
            <div class="field">
              <label for="${fid('theme')}">Slide theme</label>
              <select class="select" id="${fid('theme')}" data-slide-field="theme">
                ${THEMES.map((t) => `<option value="${t}" ${theme === t ? 'selected' : ''}>${titleCase(t)}${t === 'ivory' ? ' — light' : t === 'dark' ? ' — dark' : ' — warm'}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="${fid('title')}">Headline <span class="opt">required</span></label>
              <input class="input" id="${fid('title')}" type="text" maxlength="120" data-slide-field="title" placeholder="e.g. Quiet luxury, bottled in" value="${escapeHtml(s.title)}">
            </div>
            <div class="field">
              <label for="${fid('accent')}">Italic accent words <span class="opt">optional</span></label>
              <input class="input" id="${fid('accent')}" type="text" maxlength="60" data-slide-field="accent" placeholder="e.g. Pune." value="${escapeHtml(s.accent)}">
            </div>
            <div class="field field-full">
              <label for="${fid('subtitle')}">Subtitle <span class="opt">optional</span></label>
              <textarea class="textarea" id="${fid('subtitle')}" maxlength="320" rows="2" data-slide-field="subtitle" placeholder="A short supporting sentence for this slide…">${escapeHtml(s.subtitle)}</textarea>
            </div>
            <div class="field">
              <label for="${fid('primary_label')}">Primary button label <span class="opt">optional</span></label>
              <input class="input" id="${fid('primary_label')}" type="text" maxlength="40" data-slide-field="primary_label" placeholder="e.g. Shop the collection" value="${escapeHtml(s.primary_label)}">
            </div>
            <div class="field">
              <label for="${fid('primary_link')}">Primary button link</label>
              <input class="input" id="${fid('primary_link')}" type="text" maxlength="300" data-slide-field="primary_link" placeholder="/shop" value="${escapeHtml(s.primary_link)}">
            </div>
            <div class="field">
              <label for="${fid('secondary_label')}">Secondary link label <span class="opt">optional</span></label>
              <input class="input" id="${fid('secondary_label')}" type="text" maxlength="40" data-slide-field="secondary_label" placeholder="e.g. Find your mood" value="${escapeHtml(s.secondary_label)}">
            </div>
            <div class="field">
              <label for="${fid('secondary_link')}">Secondary link</label>
              <input class="input" id="${fid('secondary_link')}" type="text" maxlength="300" data-slide-field="secondary_link" placeholder="#moods or /shop?mood=Warm" value="${escapeHtml(s.secondary_link)}">
            </div>
            <div class="field">
              <label for="${fid('color_text')}">Bottle tint</label>
              <div class="color-input-wrap">
                <input type="color" data-slide-color-picker value="${escapeHtml(color.toLowerCase())}" aria-label="Pick slide bottle tint">
                <input class="input mono" id="${fid('color_text')}" type="text" maxlength="7" data-slide-color-text value="${escapeHtml(color.toUpperCase())}" aria-label="Slide bottle tint hex value">
              </div>
              <span class="field-hint">Tints the illustrated bottle and glow on the hero stage.</span>
            </div>
            <div class="field">
              <label for="${fid('image')}">Stage image URL <span class="opt">optional</span></label>
              <input class="input" id="${fid('image')}" type="text" maxlength="500" data-slide-field="image" placeholder="/assets/images/… — leave blank for bottle art" value="${escapeHtml(s.image)}">
              <span class="field-hint">Leave blank unless you want a photo to sit behind the bottle illustration.</span>
            </div>
          </div>
          <div class="row row-wrap" style="justify-content:space-between;align-items:flex-start">
            <span class="field-hint" style="flex:1 1 240px">Links accept storefront paths like /shop, anchors like #moods, or full https:// addresses. Unsupported links fall back to /shop on save.</span>
            <button type="button" class="btn btn-danger-outline btn-sm" data-remove-slide>${icon('trash', 14)} Remove slide</button>
          </div>
        </div>
      </details>`;
  }

  function settingsToState(settings) {
    const announcements = Array.isArray(settings.announcements) ? settings.announcements.map((item) => String(item || '').trim()) : [];
    const slides = Array.isArray(settings.hero_slides) ? settings.hero_slides.map((slide) => ({
      eyebrow: String(slide.eyebrow || '').trim(),
      title: String(slide.title || '').trim(),
      accent: String(slide.accent || '').trim(),
      subtitle: String(slide.subtitle || '').trim(),
      primary_label: String(slide.primary_label || '').trim(),
      primary_link: String(slide.primary_link || '').trim(),
      secondary_label: String(slide.secondary_label || '').trim(),
      secondary_link: String(slide.secondary_link || '').trim(),
      theme: THEMES.includes(slide.theme) ? slide.theme : 'ivory',
      bottle_color: HEX_RE.test(slide.bottle_color || '') ? slide.bottle_color.toUpperCase() : '#C9A96E',
      image: String(slide.image || '').trim(),
    })) : [];
    return {
      contact_email: String(settings.contact_email || '').trim(),
      contact_phone: String(settings.contact_phone || '').trim(),
      address: String(settings.address || '').trim(),
      grievance_name: String(settings.grievance_name || '').trim(),
      grievance_email: String(settings.grievance_email || '').trim(),
      grievance_phone: String(settings.grievance_phone || '').trim(),
      store_tagline: String(settings.store_tagline || '').trim(),
      founder_story: String(settings.founder_story || '').trim(),
      about_intro: String(settings.about_intro || '').trim(),
      shipping_fee: String(settings.shipping_fee ?? '').trim(),
      free_shipping_threshold: String(settings.free_shipping_threshold ?? '').trim(),
      announcements,
      hero_slides: slides,
    };
  }

  function stateFromPage(page) {
    const form = $('#settings-form', page);
    const fv = (name) => {
      const el = form.elements.namedItem(name);
      return el ? String(el.value ?? '').trim() : '';
    };
    const announcements = $$('[data-announcement-input]', page).map((el) => el.value.trim()).filter(Boolean);
    const hero_slides = $$('[data-slide-card]', page).map((card) => {
      const cf = (field) => {
        const el = card.querySelector(`[data-slide-field="${field}"]`);
        return el ? String(el.value ?? '').trim() : '';
      };
      const colorText = String(card.querySelector('[data-slide-color-text]').value || '').trim();
      const picker = card.querySelector('[data-slide-color-picker]');
      const bottle = HEX_RE.test(colorText) ? colorText.toUpperCase() : String(picker.value || '#C9A96E').toUpperCase();
      const theme = cf('theme');
      return {
        eyebrow: cf('eyebrow'),
        title: cf('title'),
        accent: cf('accent'),
        subtitle: cf('subtitle'),
        primary_label: cf('primary_label'),
        primary_link: cf('primary_link'),
        secondary_label: cf('secondary_label'),
        secondary_link: cf('secondary_link'),
        theme: THEMES.includes(theme) ? theme : 'ivory',
        bottle_color: bottle,
        image: cf('image'),
      };
    });
    return {
      contact_email: fv('contact_email'),
      contact_phone: fv('contact_phone'),
      address: fv('address'),
      grievance_name: fv('grievance_name'),
      grievance_email: fv('grievance_email'),
      grievance_phone: fv('grievance_phone'),
      store_tagline: fv('store_tagline'),
      founder_story: fv('founder_story'),
      about_intro: fv('about_intro'),
      shipping_fee: fv('shipping_fee'),
      free_shipping_threshold: fv('free_shipping_threshold'),
      announcements,
      hero_slides,
    };
  }

  function settingsPageHtml(settings) {
    const slides = Array.isArray(settings.hero_slides) ? settings.hero_slides : [];
    const announcements = Array.isArray(settings.announcements) ? settings.announcements : [];
    const s = settings;
    return `
      <div data-settings-page class="settings-layout">
        ${pageHead({
          title: 'Settings',
          subtitle: 'Store contact details, brand story, shipping, announcement bar and homepage hero slides.',
        })}
        <div class="error-banner" data-settings-error role="alert" tabindex="-1" hidden>${icon('alert', 16)}<span></span></div>
        <form id="settings-form" novalidate>
          <div class="stack">
            <section class="card settings-card" aria-labelledby="set-contact-title">
              <div class="card-head">
                <div><h2 class="card-title" id="set-contact-title">Contact &amp; support</h2><p class="card-sub">Shown on the contact page, footer, policies and order emails. Use the demo details or your own.</p></div>
              </div>
              <div class="card-body">
                <div class="form-grid form-grid-2">
                  <div class="field">
                    <label for="set-contact-email">Store email <span class="opt">required</span></label>
                    <input class="input" id="set-contact-email" name="contact_email" type="email" maxlength="150" autocomplete="off" value="${escapeHtml(s.contact_email || '')}">
                  </div>
                  <div class="field">
                    <label for="set-contact-phone">Store phone <span class="opt">required</span></label>
                    <input class="input" id="set-contact-phone" name="contact_phone" type="tel" maxlength="30" autocomplete="off" value="${escapeHtml(s.contact_phone || '')}">
                  </div>
                  <div class="field field-full">
                    <label for="set-address">Registered address <span class="opt">required</span></label>
                    <textarea class="textarea" id="set-address" name="address" maxlength="400" rows="2">${escapeHtml(s.address || '')}</textarea>
                  </div>
                </div>
                <hr class="divider">
                <div class="field-label" style="margin-bottom:8px">Grievance officer</div>
                <div class="form-grid form-grid-3">
                  <div class="field">
                    <label for="set-grievance-name">Officer name <span class="opt">required</span></label>
                    <input class="input" id="set-grievance-name" name="grievance_name" type="text" maxlength="100" autocomplete="off" value="${escapeHtml(s.grievance_name || '')}">
                  </div>
                  <div class="field">
                    <label for="set-grievance-email">Officer email <span class="opt">required</span></label>
                    <input class="input" id="set-grievance-email" name="grievance_email" type="email" maxlength="150" autocomplete="off" value="${escapeHtml(s.grievance_email || '')}">
                  </div>
                  <div class="field">
                    <label for="set-grievance-phone">Officer phone <span class="opt">required</span></label>
                    <input class="input" id="set-grievance-phone" name="grievance_phone" type="tel" maxlength="30" autocomplete="off" value="${escapeHtml(s.grievance_phone || '')}">
                  </div>
                </div>
                <p class="field-hint" style="margin-top:-4px">These details feed the Contact page and the grievance officer section of the store policies.</p>
              </div>
            </section>

            <section class="card settings-card" aria-labelledby="set-story-title">
              <div class="card-head">
                <div><h2 class="card-title" id="set-story-title">Brand story</h2><p class="card-sub">The words that introduce Senfluve on the About page and footer.</p></div>
              </div>
              <div class="card-body">
                <div class="form-grid form-grid-2">
                  <div class="field field-full">
                    <label for="set-tagline">Store tagline</label>
                    <input class="input" id="set-tagline" name="store_tagline" type="text" maxlength="160" autocomplete="off" value="${escapeHtml(s.store_tagline || '')}">
                    <span class="field-hint">A short line that sits beside the Senfluve name in the footer and page titles.</span>
                  </div>
                  <div class="field field-full">
                    <label for="set-about-intro">About intro</label>
                    <textarea class="textarea" id="set-about-intro" name="about_intro" maxlength="500" rows="3">${escapeHtml(s.about_intro || '')}</textarea>
                    <span class="field-hint">The opening statement at the top of the About page.</span>
                  </div>
                  <div class="field field-full">
                    <label for="set-founder-story">Founder story <span class="opt">required · at least 40 characters</span></label>
                    <textarea class="textarea" id="set-founder-story" name="founder_story" maxlength="2000" rows="6">${escapeHtml(s.founder_story || '')}</textarea>
                    <span class="field-hint" data-story-count></span>
                  </div>
                </div>
              </div>
            </section>

            <section class="card settings-card" aria-labelledby="set-shipping-title">
              <div class="card-head">
                <div><h2 class="card-title" id="set-shipping-title">Shipping</h2><p class="card-sub">Applied to the cart, checkout and order totals across the storefront.</p></div>
              </div>
              <div class="card-body">
                <div class="form-grid form-grid-2">
                  <div class="field">
                    <label for="set-shipping-fee">Standard shipping fee</label>
                    <div class="input-group">
                      <span class="input-prefix">₹</span>
                      <input class="input" id="set-shipping-fee" name="shipping_fee" type="number" min="0" max="100000" step="1" inputmode="numeric" value="${escapeHtml(s.shipping_fee ?? '')}">
                    </div>
                    <span class="field-hint">Charged on orders below the free-shipping threshold.</span>
                  </div>
                  <div class="field">
                    <label for="set-shipping-threshold">Free shipping threshold</label>
                    <div class="input-group">
                      <span class="input-prefix">₹</span>
                      <input class="input" id="set-shipping-threshold" name="free_shipping_threshold" type="number" min="0" max="1000000" step="1" inputmode="numeric" value="${escapeHtml(s.free_shipping_threshold ?? '')}">
                    </div>
                    <span class="field-hint">Orders at or above this subtotal ship free. Set to 0 so every order ships free.</span>
                  </div>
                </div>
                <div class="muted-box" style="margin-top:2px" data-shipping-preview></div>
              </div>
            </section>

            <section class="card settings-card" aria-labelledby="set-announcements-title">
              <div class="card-head">
                <div><h2 class="card-title" id="set-announcements-title">Announcement bar</h2><p class="card-sub">Short messages that scroll across the top of the storefront. Add 1–8 messages, up to 80 characters each.</p></div>
                <span class="badge badge-neutral badge-plain" data-ann-count>${announcements.length} / 8</span>
              </div>
              <div class="card-body">
                <div data-announcements-list>
                  ${announcements.map((item, index) => announcementRowHtml(item, index)).join('')}
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-add-announcement>${icon('plus', 14)} Add announcement</button>
              </div>
            </section>

            <section class="card settings-card" aria-labelledby="set-slides-title">
              <div class="card-head">
                <div><h2 class="card-title" id="set-slides-title">Homepage hero slides</h2><p class="card-sub">The first slide visitors see. Up to 5 slides crossfade every 6 seconds, each with its own theme and bottle tint.</p></div>
                <span class="badge badge-gold badge-plain" data-slide-count>${slides.length} / 5 slides</span>
              </div>
              <div class="card-body">
                <div data-slide-list>
                  ${slides.map((slide, index) => slideCardHtml(slide, index, index, index === 0)).join('')}
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-add-slide>${icon('plus', 14)} Add slide</button>
                <p class="field-hint" style="margin-top:10px">The first slide is active when the homepage loads. Keep headlines specific and link buttons to collections, products or sections on the storefront.</p>
              </div>
            </section>
          </div>
        </form>

        <div class="settings-save-bar">
          <p><span data-save-status data-state="clean">All changes saved.</span></p>
          <div class="row">
            <button type="button" class="btn btn-secondary" data-discard disabled>Discard changes</button>
            <button type="submit" form="settings-form" class="btn btn-primary" data-save-settings>${icon('check', 15)} Save changes</button>
          </div>
        </div>
      </div>`;
  }

  Admin.routes.settings = async function settings(main, route, token) {
    const data = await api('/settings');
    if (!Admin.isCurrent(token)) return;

    let saved = data.settings;
    let baselineState = settingsToState(saved);
    let page = null;
    let dirty = false;
    let saving = false;
    let annSeq = 0;
    let slideSeq = 0;

    function beforeUnload(event) {
      if (!dirty || saving) return;
      if (!page || !document.contains(page)) return;
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener(
      'hashchange',
      () => {
        window.removeEventListener('beforeunload', beforeUnload);
      },
      { once: true }
    );

    function showError(message) {
      if (!page) return;
      const box = $('[data-settings-error]', page);
      if (!box) return;
      box.hidden = !message;
      box.querySelector('span').textContent = message || '';
      if (message) {
        box.scrollIntoView({ block: 'center', behavior: 'auto' });
        box.focus({ preventScroll: true });
      }
    }

    function updateShippingPreview() {
      const feeEl = $('#set-shipping-fee', page);
      const thresholdEl = $('#set-shipping-threshold', page);
      const preview = $('[data-shipping-preview]', page);
      const storyCount = $('[data-story-count]', page);
      const storyEl = $('#set-founder-story', page);
      if (storyCount && storyEl) {
        const n = storyEl.value.trim().length;
        storyCount.textContent = `${n} characters${n < 40 ? ' — needs at least 40' : ''}`;
      }
      if (!preview || !feeEl || !thresholdEl) return;
      const fee = Number(feeEl.value);
      const threshold = Number(thresholdEl.value);
      if (feeEl.value.trim() === '' || thresholdEl.value.trim() === '' || !Number.isFinite(fee) || !Number.isFinite(threshold)) {
        preview.textContent = 'Enter a shipping fee and free-shipping threshold to preview the customer-facing message.';
        return;
      }
      preview.innerHTML = threshold <= 0
        ? `<strong>Every order ships free.</strong> The ${fmtINR(fee)} shipping fee won’t be charged while the threshold is ₹0.`
        : `Orders under ${fmtINR(threshold)} pay ${fmtINR(fee)} shipping. <strong>Orders of ${fmtINR(threshold)} or more ship free.</strong>`;
    }

    function refreshDirty() {
      if (!page) return;
      const state = stateFromPage(page);
      dirty = JSON.stringify(state) !== JSON.stringify(baselineState);
      const status = $('[data-save-status]', page);
      const discard = $('[data-discard]', page);
      const saveBtn = $('[data-save-settings]', page);
      if (status) {
        status.dataset.state = saving ? 'saving' : dirty ? 'dirty' : 'clean';
        status.textContent = saving ? 'Saving changes…' : dirty ? 'Unsaved changes — save to update the storefront.' : 'All changes saved.';
      }
      if (discard) discard.disabled = !dirty || saving;
      if (saveBtn) {
        saveBtn.disabled = saving;
        saveBtn.classList.toggle('is-loading', saving);
      }
    }

    function refreshAnnouncementUi() {
      const rows = $$('[data-announcement-row]', page);
      rows.forEach((row) => {
        const btn = row.querySelector('[data-remove-announcement]');
        if (btn) btn.disabled = rows.length <= 1;
      });
      const count = $('[data-ann-count]', page);
      if (count) count.textContent = `${rows.length} / 8`;
      const addBtn = $('[data-add-announcement]', page);
      if (addBtn) addBtn.disabled = rows.length >= 8;
    }

    function updateSlideSummary(card, index) {
      const get = (field) => {
        const el = card.querySelector(`[data-slide-field="${field}"]`);
        return el ? el.value : '';
      };
      const summary = card.querySelector('[data-slide-summary]');
      const themePreview = card.querySelector('[data-slide-theme-preview]');
      const swatch = card.querySelector('[data-slide-swatch]');
      const theme = get('theme');
      if (summary) summary.textContent = slideSummaryText({ title: get('title'), accent: get('accent'), eyebrow: get('eyebrow') }, index);
      if (themePreview) themePreview.textContent = titleCase(THEMES.includes(theme) ? theme : 'ivory');
      if (swatch) {
        const text = String(card.querySelector('[data-slide-color-text]').value || '').trim();
        const picker = card.querySelector('[data-slide-color-picker]');
        swatch.style.background = HEX_RE.test(text) ? text : picker.value || '#C9A96E';
      }
    }

    function refreshSlidesUi() {
      const cards = $$('[data-slide-card]', page);
      cards.forEach((card, index) => {
        const btn = card.querySelector('[data-remove-slide]');
        if (btn) btn.disabled = cards.length <= 1;
        updateSlideSummary(card, index);
      });
      const count = $('[data-slide-count]', page);
      if (count) count.textContent = `${cards.length} / 5 slides`;
      const addBtn = $('[data-add-slide]', page);
      if (addBtn) addBtn.disabled = cards.length >= 5;
    }

    function validate() {
      const state = stateFromPage(page);
      const field = (name) => $('#settings-form', page).elements.namedItem(name);
      if (!EMAIL_RE.test(state.contact_email)) {
        return { message: 'Enter a valid store contact email.', el: field('contact_email') };
      }
      if (state.contact_phone.replace(/\D/g, '').length < 10) {
        return { message: 'Enter a valid store phone number (at least 10 digits).', el: field('contact_phone') };
      }
      if (!state.address) return { message: 'Registered address is required.', el: field('address') };
      if (!state.grievance_name) return { message: 'Grievance officer name is required.', el: field('grievance_name') };
      if (!EMAIL_RE.test(state.grievance_email)) {
        return { message: 'Enter a valid grievance officer email.', el: field('grievance_email') };
      }
      if (state.grievance_phone.replace(/\D/g, '').length < 10) {
        return { message: 'Enter a valid grievance officer phone number (at least 10 digits).', el: field('grievance_phone') };
      }
      if (state.founder_story.length < 40) {
        return { message: 'Founder story should be at least a short paragraph (40 characters or more).', el: field('founder_story') };
      }
      const fee = Number(state.shipping_fee);
      if (state.shipping_fee === '' || !Number.isFinite(fee) || fee < 0) {
        return { message: 'Shipping fee must be 0 or more.', el: field('shipping_fee') };
      }
      const threshold = Number(state.free_shipping_threshold);
      if (state.free_shipping_threshold === '' || !Number.isFinite(threshold) || threshold < 0) {
        return { message: 'Free shipping threshold must be 0 or more.', el: field('free_shipping_threshold') };
      }
      if (!state.announcements.length) {
        return { message: 'Add at least one announcement message.', el: $('[data-announcement-input]', page) };
      }
      if (!state.hero_slides.length) {
        return { message: 'Add at least one hero slide.', el: $('[data-add-slide]', page) };
      }
      const cards = $$('[data-slide-card]', page);
      for (let i = 0; i < state.hero_slides.length; i += 1) {
        if (!state.hero_slides[i].title) {
          const input = cards[i] ? cards[i].querySelector('[data-slide-field="title"]') : null;
          if (cards[i]) cards[i].open = true;
          return { message: `Hero slide ${i + 1}: headline is required.`, el: input };
        }
      }
      return null;
    }

    async function save() {
      if (saving) return;
      showError('');
      const state = stateFromPage(page);
      if (JSON.stringify(state) === JSON.stringify(baselineState)) {
        toast('No changes to save.', 'info');
        return;
      }
      const problem = validate();
      if (problem) {
        showError(problem.message);
        toast(problem.message, 'error');
        if (problem.el && typeof problem.el.focus === 'function') {
          problem.el.focus({ preventScroll: false });
        }
        return;
      }
      saving = true;
      refreshDirty();
      const payload = {
        ...state,
        shipping_fee: Number(state.shipping_fee),
        free_shipping_threshold: Number(state.free_shipping_threshold),
      };
      try {
        const result = await api('/settings', { method: 'PUT', body: payload });
        saved = result.settings;
        saving = false;
        paint(saved);
        toast('Store settings saved.');
      } catch (error) {
        if (error && error.status === 401) return;
        saving = false;
        refreshDirty();
        const message = error.message || 'Could not save settings.';
        showError(message);
        toast('Settings were not saved. Please review the form.', 'error');
      }
    }

    function bind() {
      const form = $('#settings-form', page);
      const announcementsList = $('[data-announcements-list]', page);
      const slidesList = $('[data-slide-list]', page);

      annSeq = $$('[data-announcement-row]', page).length;
      slideSeq = $$('[data-slide-card]', page).length;

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        save();
      });

      function onEdit(event) {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const annRow = target.closest('[data-announcement-row]');
        if (annRow && target.matches('[data-announcement-input]')) {
          refreshDirty();
          return;
        }

        const card = target.closest('[data-slide-card]');
        if (card) {
          const picker = card.querySelector('[data-slide-color-picker]');
          const colorText = card.querySelector('[data-slide-color-text]');
          if (target === picker) {
            colorText.value = picker.value.toUpperCase();
          } else if (target === colorText) {
            const value = colorText.value.trim();
            if (HEX_RE.test(value)) picker.value = value.toLowerCase();
          }
          if (target.matches('[data-slide-field], [data-slide-color-picker], [data-slide-color-text]')) {
            const cards = $$('[data-slide-card]', page);
            updateSlideSummary(card, cards.indexOf(card));
          }
        }

        updateShippingPreview();
        refreshDirty();
      }

      page.addEventListener('input', onEdit);
      page.addEventListener('change', onEdit);
      page.addEventListener('focusout', (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (target.matches('[data-slide-color-text]')) {
          const card = target.closest('[data-slide-card]');
          const picker = card.querySelector('[data-slide-color-picker]');
          if (HEX_RE.test(target.value.trim())) target.value = target.value.trim().toUpperCase();
          else target.value = picker.value.toUpperCase();
          updateSlideSummary(card, $$('[data-slide-card]', page).indexOf(card));
          refreshDirty();
        }
        if (target.matches('[data-slide-color-picker]')) {
          // Picker value was already mirrored to the text field on input.
        }
      });

      page.addEventListener('click', async (event) => {
        const addAnn = event.target.closest('[data-add-announcement]');
        if (addAnn) {
          const rows = $$('[data-announcement-row]', page);
          if (rows.length >= 8) {
            toast('You can add up to 8 announcements.', 'error');
            return;
          }
          announcementsList.insertAdjacentHTML('beforeend', announcementRowHtml('', annSeq++));
          refreshAnnouncementUi();
          refreshDirty();
          const inputs = $$('[data-announcement-input]', announcementsList);
          if (inputs.length) inputs[inputs.length - 1].focus();
          return;
        }

        const removeAnn = event.target.closest('[data-remove-announcement]');
        if (removeAnn) {
          const rows = $$('[data-announcement-row]', page);
          if (rows.length <= 1) {
            toast('Keep at least one announcement.', 'error');
            return;
          }
          const row = removeAnn.closest('[data-announcement-row]');
          row.remove();
          refreshAnnouncementUi();
          refreshDirty();
          return;
        }

        const addSlide = event.target.closest('[data-add-slide]');
        if (addSlide) {
          const cards = $$('[data-slide-card]', page);
          if (cards.length >= 5) {
            toast('The hero can have up to 5 slides.', 'error');
            return;
          }
          slidesList.insertAdjacentHTML('beforeend', slideCardHtml(DEFAULT_SLIDE, cards.length, slideSeq++, true));
          refreshSlidesUi();
          refreshDirty();
          const newCards = $$('[data-slide-card]', slidesList);
          const newest = newCards[newCards.length - 1];
          const titleInput = newest.querySelector('[data-slide-field="title"]');
          if (titleInput) titleInput.focus();
          return;
        }

        const removeSlide = event.target.closest('[data-remove-slide]');
        if (removeSlide) {
          const cards = $$('[data-slide-card]', page);
          if (cards.length <= 1) {
            toast('Keep at least one hero slide.', 'error');
            return;
          }
          removeSlide.closest('[data-slide-card]').remove();
          refreshSlidesUi();
          refreshDirty();
          return;
        }

        const discard = event.target.closest('[data-discard]');
        if (discard) {
          if (!dirty || saving) return;
          const ok = await confirm({
            title: 'Discard unsaved changes?',
            message: 'Your edits to store settings will be replaced with the last saved version. This can’t be undone.',
            confirmLabel: 'Discard changes',
            danger: true,
          });
          if (!ok || !page || !document.contains(page)) return;
          paint(saved);
          toast('Unsaved changes discarded.', 'info');
          return;
        }

        if (event.target.closest('[data-save-settings]')) {
          // The button submits #settings-form through its form attribute; this fallback covers unusual browsers.
          if (!form.contains(document.activeElement)) {
            // no-op — native submit handles it
          }
        }
      });

      refreshAnnouncementUi();
      refreshSlidesUi();
      updateShippingPreview();
      refreshDirty();
    }

    function paint(settings) {
      main.innerHTML = settingsPageHtml(settings);
      page = $('[data-settings-page]', main);
      baselineState = settingsToState(settings);
      dirty = false;
      bind();
    }

    paint(saved);
  };

  /* ═══════════════════════════════════════════════════════════════════
     SEARCH RESULTS PAGE
     ═══════════════════════════════════════════════════════════════════ */

  Admin.routes.search = async function search(main, route, token) {
    const q = String(route.query.q || '').trim().slice(0, 80);
    let data = { orders: [], products: [], customers: [] };
    if (q) {
      data = await api('/search?q=' + encodeURIComponent(q));
      if (!Admin.isCurrent(token)) return;
    } else if (!Admin.isCurrent(token)) {
      return;
    }

    const orders = data.orders || [];
    const products = data.products || [];
    const customers = data.customers || [];
    const total = orders.length + products.length + customers.length;

    const ordersHtml = orders.length
      ? `<div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th class="num">Total</th><th class="cell-actions"><span class="sr-only">Open</span></th></tr></thead>
            <tbody>
              ${orders.map((o) => `
                <tr>
                  <td><a class="link" href="#/orders/${o.id}">${escapeHtml(o.order_number)}</a></td>
                  <td><span class="cell-main" style="font-weight:500">${escapeHtml(o.customer)}</span></td>
                  <td class="num"><strong>${fmtINR(o.total)}</strong></td>
                  <td class="cell-actions"><a class="btn btn-secondary btn-sm" href="#/orders/${o.id}">Open order</a></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`
      : `<p class="card-sub" style="padding:14px 18px">No orders match “${escapeHtml(q)}”.</p>`;

    const productsHtml = products.length
      ? `<div class="list-rows">
          ${products.map((p) => `
            <a class="list-row is-link" href="#/products?edit=${p.id}">
              <img class="mini-thumb" src="${escapeHtml(p.image)}" alt="" width="34" height="42" loading="lazy">
              <span class="row-main"><strong>${escapeHtml(p.name)}</strong><small>${fmtINR(p.min_price)} · ${p.status === 'active' ? 'Active' : 'Draft'}</small></span>
              <span class="btn btn-secondary btn-sm">Edit product</span>
            </a>`).join('')}
        </div>`
      : `<p class="card-sub" style="padding:14px 18px">No products match “${escapeHtml(q)}”.</p>`;

    const customersHtml = customers.length
      ? `<div class="list-rows">
          ${customers.map((c) => `
            <a class="list-row is-link" href="#/customers?open=${encodeURIComponent(c.email)}">
              ${Admin.avatar(c.name, 'avatar-sm')}
              <span class="row-main"><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.email)}</small></span>
              <span class="row-side"><strong>${fmtINR(c.total_spent)}</strong><small>lifetime spend</small></span>
            </a>`).join('')}
        </div>`
      : `<p class="card-sub" style="padding:14px 18px">No customers match “${escapeHtml(q)}”.</p>`;

    const idleHtml = emptyState({
      iconName: 'search',
      title: 'Search the demo store',
      text: 'Look up an order number, a customer name or email, or a product. Try SF-1001, demo@senfluve.com or Demo 1.',
    });

    const noResultsHtml = emptyState({
      iconName: 'search',
      title: `No results for “${q}”`,
      text: 'Try an order number like SF-1001, a customer email like demo@senfluve.com, or a product name like Demo 1.',
      action: `<div class="row row-wrap" style="justify-content:center;margin-top:8px"><a class="btn btn-secondary" href="#/orders">Browse orders</a><a class="btn btn-secondary" href="#/products">Browse products</a></div>`,
    });

    const resultsHtml = q
      ? (total
          ? `<div class="stack">
              <section class="card" aria-labelledby="search-orders-title">
                <div class="card-head"><div><h2 class="card-title" id="search-orders-title">Orders</h2><p class="card-sub">${orders.length} ${orders.length === 1 ? 'matching order' : 'matching orders'}</p></div><a class="btn btn-secondary btn-sm" href="#/orders">All orders</a></div>
                <div style="margin-top:10px">${ordersHtml}</div>
              </section>
              <section class="card" aria-labelledby="search-products-title">
                <div class="card-head"><div><h2 class="card-title" id="search-products-title">Products</h2><p class="card-sub">${products.length} ${products.length === 1 ? 'matching product' : 'matching products'}</p></div><a class="btn btn-secondary btn-sm" href="#/products">All products</a></div>
                <div style="margin-top:10px">${productsHtml}</div>
              </section>
              <section class="card" aria-labelledby="search-customers-title">
                <div class="card-head"><div><h2 class="card-title" id="search-customers-title">Customers</h2><p class="card-sub">${customers.length} ${customers.length === 1 ? 'matching customer' : 'matching customers'}</p></div><a class="btn btn-secondary btn-sm" href="#/customers">All customers</a></div>
                <div style="margin-top:10px">${customersHtml}</div>
              </section>
            </div>`
          : `<div class="card"><div class="card-body">${noResultsHtml}</div></div>`)
      : `<div class="card"><div class="card-body">${idleHtml}</div></div>`;

    main.innerHTML = `
      <div data-search-page>
        ${pageHead({
          title: 'Search',
          subtitle: q ? `${total} ${total === 1 ? 'result' : 'results'} for “<strong>${escapeHtml(q)}</strong>” across orders, products and customers.` : 'Find orders, products and customers in the demo store.',
        })}
        <form class="search-page-form" data-search-page-form novalidate>
          <div class="search-field">
            ${icon('search', 16)}
            <input type="search" id="search-page-input" value="${escapeHtml(q)}" placeholder="Order number, customer or product…" aria-label="Search orders, products and customers" autocomplete="off">
          </div>
          <button type="submit" class="btn btn-primary">${icon('search', 15)} Search</button>
        </form>
        ${resultsHtml}
      </div>`;

    const page = $('[data-search-page]', main);
    const form = $('[data-search-page-form]', page);
    const input = $('#search-page-input', page);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const next = input.value.trim();
      if (!next) {
        input.focus();
        toast('Enter something to search for.', 'info');
        return;
      }
      Admin.go('#/search?q=' + encodeURIComponent(next));
    });
    window.setTimeout(() => {
      if (page && document.contains(page)) input.focus({ preventScroll: true });
    }, 40);
  };

  /* ═══════════════════════════════════════════════════════════════════
     NOT FOUND
     ═══════════════════════════════════════════════════════════════════ */

  Admin.routes.notfound = function notfound(main) {
    main.innerHTML = `
      <div class="card">
        <div class="card-body">
          ${emptyState({
            iconName: 'search',
            title: 'Page not found',
            text: 'The admin page you’re looking for doesn’t exist or may have moved.',
            action: `<a class="btn btn-primary" href="#/dashboard">${icon('home', 15)} Back to home</a>`,
          })}
        </div>
      </div>`;
  };
})();
