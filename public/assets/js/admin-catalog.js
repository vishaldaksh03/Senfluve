/* Senfluve Admin — products and customers */
(function () {
  'use strict';
  const Admin = window.Admin;
  const { $, $$, escapeHtml, fmtINR, fmtNum, fmtDate, fmtDateTime, timeAgo, titleCase, slugify } = Admin.utils;
  const { icon, pageHead, emptyState, confirm, openModal, toast, api } = Admin;

  const MOODS = ['Fresh', 'Woody', 'Floral', 'Warm'];
  const FOR_WHOM = ['Men', 'Women', 'Unisex'];
  const HEX_RE = /^#[0-9a-f]{6}$/i;

  const DEFAULT_VARIANTS = [
    { label: '20 ml', ml: 20, price: 399, stock: 25, sku: '' },
    { label: '50 ml', ml: 50, price: 699, stock: 15, sku: '' },
  ];

  function productCover(product, slug, galleryText, image, color, name) {
    const gallery = Array.isArray(galleryText)
      ? galleryText
      : String(galleryText || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (gallery.length) return gallery[0];
    if (image) return image;
    const safeSlug = slug || slugify(product && product.name) || 'demo';
    const params = new URLSearchParams({ view: '1' });
    const tint = HEX_RE.test(color || '') ? color : '';
    if (tint) params.set('color', tint);
    const label = String(name || (product && product.name) || '').trim();
    if (label) params.set('name', label);
    if (product && product.type === 'set') params.set('type', 'set');
    return `/media/bottle/${encodeURIComponent(safeSlug)}.svg?${params.toString()}`;
  }

  /* ═══════════════════════════════════════════════════════════════════
     PRODUCTS
     ═══════════════════════════════════════════════════════════════════ */

  function variantRowHtml(variant = {}) {
    const label = variant.label || '';
    return `
      <div class="variant-row" data-variant-row data-id="${variant.id ? escapeHtml(variant.id) : ''}">
        <div class="variant-cell">
          <label>Size / option label</label>
          <input class="input" type="text" data-variant-field="label" maxlength="30" placeholder="e.g. 20 ml" value="${escapeHtml(label)}" aria-label="Size or option label">
        </div>
        <div class="variant-cell">
          <label>ML</label>
          <input class="input" type="number" data-variant-field="ml" min="0" max="10000" step="1" inputmode="numeric" placeholder="20" value="${variant.ml == null ? '' : escapeHtml(variant.ml)}" aria-label="Volume in millilitres">
        </div>
        <div class="variant-cell">
          <label>Price (₹)</label>
          <input class="input" type="number" data-variant-field="price" min="1" max="10000000" step="1" inputmode="numeric" placeholder="399" value="${variant.price == null ? '' : escapeHtml(variant.price)}" aria-label="Price in rupees">
        </div>
        <div class="variant-cell">
          <label>Stock</label>
          <input class="input" type="number" data-variant-field="stock" min="0" max="1000000" step="1" inputmode="numeric" placeholder="25" value="${variant.stock == null ? '' : escapeHtml(variant.stock)}" aria-label="Units in stock">
        </div>
        <div class="variant-cell">
          <label>SKU <span style="text-transform:none;letter-spacing:0;font-weight:400">(optional)</span></label>
          <input class="input" type="text" data-variant-field="sku" maxlength="40" placeholder="Auto-generated" value="${escapeHtml(variant.sku || '')}" aria-label="SKU">
        </div>
        <button type="button" class="variant-remove" data-remove-variant aria-label="Remove this size or option">${icon('trash', 15)}<span class="variant-remove-label">Remove</span></button>
      </div>`;
  }

  function openProductEditor(product, onSaved, onDeleted) {
    const isNew = !product;
    const p = product || {
      name: '',
      slug: '',
      tagline: '',
      description: '',
      type: 'perfume',
      mood: 'Fresh',
      for_whom: 'Unisex',
      top_notes: '',
      heart_notes: '',
      base_notes: '',
      longevity: '',
      bottle_color: '#C9A96E',
      badge: '',
      image: '',
      gallery: [],
      status: 'active',
      is_bestseller: false,
      is_discovery_set: false,
      how_to_wear: '',
      variants: DEFAULT_VARIANTS,
    };
    const variants = p.variants && p.variants.length ? p.variants : DEFAULT_VARIANTS;
    const galleryText = Array.isArray(p.gallery) ? p.gallery.join('\n') : '';
    const color = HEX_RE.test(p.bottle_color || '') ? p.bottle_color : '#C9A96E';
    const isPerfume = p.type !== 'set';

    const body = `
      <form id="product-edit-form" novalidate>
        <div class="error-banner" data-product-error role="alert" tabindex="-1" hidden>${icon('alert', 16)}<span></span></div>

        <div class="modal-section">
          <div class="modal-section-title">${icon('products', 16)} Basic details</div>
          <div class="form-grid form-grid-2">
            <div class="field">
              <label for="product-name">Product name <span class="opt">required</span></label>
              <input class="input" id="product-name" name="name" type="text" maxlength="100" autocomplete="off" placeholder="e.g. Demo 11" value="${escapeHtml(p.name)}" required>
            </div>
            <div class="field">
              <label for="product-slug">URL slug <span class="opt">optional</span></label>
              <input class="input" id="product-slug" name="slug" type="text" maxlength="100" autocomplete="off" placeholder="auto-generated-from-name" value="${escapeHtml(p.slug || '')}">
              <span class="field-hint">Storefront path: /product/<span data-slug-preview>${escapeHtml(p.slug || slugify(p.name) || 'your-product')}</span></span>
            </div>
            <div class="field">
              <label for="product-type">Product type</label>
              <select class="select" id="product-type" name="type">
                <option value="perfume" ${p.type !== 'set' ? 'selected' : ''}>Eau de parfum</option>
                <option value="set" ${p.type === 'set' ? 'selected' : ''}>Set / gift box</option>
              </select>
            </div>
            <div class="field">
              <label for="product-status">Status</label>
              <select class="select" id="product-status" name="status">
                <option value="active" ${p.status !== 'draft' ? 'selected' : ''}>Active — visible on storefront</option>
                <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Draft — hidden from storefront</option>
              </select>
            </div>
            <div class="field perfume-only" ${isPerfume ? '' : 'hidden'}>
              <label for="product-mood">Mood</label>
              <select class="select" id="product-mood" name="mood">
                ${MOODS.map((m) => `<option value="${m}" ${p.mood === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
              <span class="field-hint">Used for Shop by Mood and storefront filters.</span>
            </div>
            <div class="field">
              <label for="product-for-whom">Made for</label>
              <select class="select" id="product-for-whom" name="for_whom">
                ${FOR_WHOM.map((w) => `<option value="${w}" ${p.for_whom === w ? 'selected' : ''}>${w}</option>`).join('')}
              </select>
            </div>
            <div class="field field-full">
              <label for="product-tagline">Tagline <span class="opt">optional</span></label>
              <input class="input" id="product-tagline" name="tagline" type="text" maxlength="160" placeholder="A short line shown under the product name" value="${escapeHtml(p.tagline || '')}">
            </div>
            <div class="field field-full">
              <label for="product-description">Description <span class="opt">optional</span></label>
              <textarea class="textarea" id="product-description" name="description" maxlength="3000" rows="4" placeholder="Describe the fragrance, its character and who it suits…">${escapeHtml(p.description || '')}</textarea>
            </div>
          </div>
        </div>

        <div class="modal-section">
          <div class="modal-section-title">${icon('tag', 16)} Pricing, sizes &amp; stock</div>
          <div class="variant-list" data-variant-list>
            ${variants.map(variantRowHtml).join('')}
          </div>
          <div class="variant-add-row">
            <button type="button" class="btn btn-secondary btn-sm" data-add-variant>${icon('plus', 14)} Add size or option</button>
            <span class="field-hint">Up to 8 options per product. SKU is generated automatically when left blank.</span>
          </div>
        </div>

        <div class="modal-section">
          <div class="modal-section-title">${icon('sparkle', 16)} Fragrance profile</div>
          <div class="form-grid form-grid-3">
            <div class="field">
              <label for="product-top-notes">Top notes</label>
              <input class="input" id="product-top-notes" name="top_notes" type="text" maxlength="200" placeholder="e.g. Bergamot, pink pepper" value="${escapeHtml(p.top_notes || '')}">
            </div>
            <div class="field">
              <label for="product-heart-notes">Heart notes</label>
              <input class="input" id="product-heart-notes" name="heart_notes" type="text" maxlength="200" placeholder="e.g. Rose, jasmine" value="${escapeHtml(p.heart_notes || '')}">
            </div>
            <div class="field">
              <label for="product-base-notes">Base notes</label>
              <input class="input" id="product-base-notes" name="base_notes" type="text" maxlength="200" placeholder="e.g. Amber, cedarwood" value="${escapeHtml(p.base_notes || '')}">
            </div>
            <div class="field perfume-only" ${isPerfume ? '' : 'hidden'}>
              <label for="product-longevity">Longevity <span class="opt">optional</span></label>
              <input class="input" id="product-longevity" name="longevity" type="text" maxlength="60" placeholder="e.g. 6–8 hours on skin" value="${escapeHtml(p.longevity || '')}">
              <span class="field-hint">Shown on the product page when filled in.</span>
            </div>
            <div class="field field-full">
              <label for="product-how-to-wear">How to wear <span class="opt">optional</span></label>
              <textarea class="textarea" id="product-how-to-wear" name="how_to_wear" maxlength="1500" rows="3" placeholder="Application tips and layering suggestions…">${escapeHtml(p.how_to_wear || '')}</textarea>
            </div>
          </div>
        </div>

        <div class="modal-section">
          <div class="modal-section-title">${icon('image', 16)} Media &amp; bottle art</div>
          <div class="form-grid form-grid-2">
            <div class="field">
              <label for="product-color-text">Bottle tint</label>
              <div class="color-input-wrap">
                <input type="color" id="product-color-picker" value="${escapeHtml(color.toLowerCase())}" aria-label="Pick bottle tint colour">
                <input class="input mono" id="product-color-text" name="bottle_color" type="text" maxlength="7" placeholder="#C9A96E" value="${escapeHtml(color.toUpperCase())}" aria-label="Bottle tint hex value">
              </div>
              <span class="field-hint">Tints the generated bottle image used when no photo is set.</span>
            </div>
            <div class="field">
              <label for="product-badge">Badge <span class="opt">optional</span></label>
              <input class="input" id="product-badge" name="badge" type="text" maxlength="40" placeholder="e.g. New, Bestseller" value="${escapeHtml(p.badge || '')}">
            </div>
            <div class="field field-full">
              <label for="product-image">Main image URL or path <span class="opt">optional</span></label>
              <input class="input" id="product-image" name="image" type="text" maxlength="500" autocomplete="off" placeholder="/assets/images/your-photo.jpg — leave blank to use generated bottle art" value="${escapeHtml(p.image || '')}">
              <span class="field-hint">Leave blank for perfumes to use the tinted bottle illustration. Local paths such as /assets/images/… or https:// URLs work.</span>
            </div>
            <div class="field field-full">
              <label for="product-gallery">Gallery image URLs <span class="opt">optional — one per line, up to 6</span></label>
              <textarea class="textarea" id="product-gallery" name="gallery" rows="2" placeholder="/assets/images/photo-1.jpg&#10;/assets/images/photo-2.jpg">${escapeHtml(galleryText)}</textarea>
              <span class="field-hint">When gallery images are present they replace the main image and generated views on the product page.</span>
            </div>
          </div>
          <div class="media-preview">
            <img data-image-preview src="${escapeHtml(productCover(p, p.slug, p.gallery || [], p.image || '', color, p.name))}" alt="Product image preview" width="54" height="68">
            <div><strong style="color:var(--text);display:block;font-size:12.5px">Cover preview</strong><span data-image-preview-caption>${(p.gallery && p.gallery.length) ? 'First gallery image' : p.image ? 'Main image' : 'Generated bottle illustration'}</span></div>
          </div>
        </div>

        <div class="modal-section">
          <div class="modal-section-title">${icon('star', 16)} Merchandising</div>
          <div class="checkbox-row" style="margin-bottom:0">
            <label class="checkbox">
              <input type="checkbox" name="is_bestseller" ${p.is_bestseller ? 'checked' : ''}>
              <span><strong>Best seller</strong><small>Prioritised in the homepage bestsellers and shop sorting.</small></span>
            </label>
            <label class="checkbox">
              <input type="checkbox" name="is_discovery_set" ${p.is_discovery_set ? 'checked' : ''}>
              <span><strong>Discovery Set</strong><small>Powers the Discovery Set banner on the homepage. Use for one set only.</small></span>
            </label>
          </div>
        </div>
      </form>`;

    const footer = `
      ${!isNew ? `<button type="button" class="btn btn-danger-outline foot-left" data-product-delete>${icon('trash', 15)} Delete</button>` : ''}
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="submit" form="product-edit-form" class="btn btn-primary" data-product-save>${icon('check', 15)} ${isNew ? 'Create product' : 'Save changes'}</button>`;

    const modal = openModal({
      title: isNew ? 'Add product' : 'Edit product',
      subtitle: isNew ? 'Create a new fragrance or set for the Senfluve storefront.' : `${p.name} · demo catalog`,
      size: 'xl',
      body,
      footer,
      initialFocus: '#product-name',
    });

    const overlay = modal.overlay;
    const form = overlay.querySelector('#product-edit-form');
    const errorBox = overlay.querySelector('[data-product-error]');
    const variantList = overlay.querySelector('[data-variant-list]');
    const typeSelect = overlay.querySelector('#product-type');
    const slugInput = overlay.querySelector('#product-slug');
    const nameInput = overlay.querySelector('#product-name');
    const slugPreview = overlay.querySelector('[data-slug-preview]');
    const picker = overlay.querySelector('#product-color-picker');
    const colorText = overlay.querySelector('#product-color-text');
    const imageInput = overlay.querySelector('#product-image');
    const galleryInput = overlay.querySelector('#product-gallery');
    const preview = overlay.querySelector('[data-image-preview]');
    const previewCaption = overlay.querySelector('[data-image-preview-caption]');
    const saveBtn = overlay.querySelector('[data-product-save]');

    const fieldValue = (name) => {
      const el = form.elements.namedItem(name);
      return el ? String(el.value || '').trim() : '';
    };
    const fieldChecked = (name) => {
      const el = form.elements.namedItem(name);
      return Boolean(el && el.checked);
    };

    function showError(message) {
      errorBox.hidden = !message;
      errorBox.querySelector('span').textContent = message || '';
      if (message) errorBox.focus({ preventScroll: true });
    }

    function syncType() {
      const perfume = typeSelect.value !== 'set';
      $$('.perfume-only', form).forEach((el) => {
        el.hidden = !perfume;
      });
    }

    function updatePreview() {
      const currentSlug = (slugInput.value.trim() || slugify(nameInput.value.trim()) || 'demo').toLowerCase();
      const galleryLines = galleryInput.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const image = imageInput.value.trim();
      const rawColor = colorText.value.trim();
      const tint = HEX_RE.test(rawColor) ? rawColor.toUpperCase() : (picker.value || '#C9A96E').toUpperCase();
      const src = productCover(null, currentSlug, galleryLines, image, tint, nameInput.value.trim());
      preview.src = src;
      preview.alt = image || galleryLines.length ? 'Product image preview' : 'Generated bottle illustration preview';
      previewCaption.textContent = galleryLines.length ? 'First gallery image' : image ? 'Main image' : 'Generated bottle illustration';
    }

    typeSelect.addEventListener('change', syncType);
    nameInput.addEventListener('input', () => {
      if (!slugInput.value.trim() || slugInput.dataset.auto === '1') {
        // Keep the slug field untouched; only reflect the derived path in the hint and preview.
      }
      updatePreview();
    });
    slugInput.addEventListener('input', () => {
      slugPreview.textContent = slugInput.value.trim() || slugify(nameInput.value.trim()) || 'your-product';
      updatePreview();
    });
    imageInput.addEventListener('input', updatePreview);
    galleryInput.addEventListener('input', updatePreview);
    picker.addEventListener('input', () => {
      colorText.value = picker.value.toUpperCase();
      updatePreview();
    });
    colorText.addEventListener('input', () => {
      const value = colorText.value.trim();
      if (HEX_RE.test(value)) picker.value = value.toLowerCase();
      updatePreview();
    });
    colorText.addEventListener('blur', () => {
      if (HEX_RE.test(colorText.value.trim())) colorText.value = colorText.value.trim().toUpperCase();
    });

    variantList.addEventListener('click', (event) => {
      const remove = event.target.closest('[data-remove-variant]');
      if (!remove) return;
      if (variantList.querySelectorAll('[data-variant-row]').length <= 1) {
        toast('Keep at least one size or option.', 'error');
        return;
      }
      remove.closest('[data-variant-row]').remove();
    });
    overlay.querySelector('[data-add-variant]').addEventListener('click', () => {
      if (variantList.querySelectorAll('[data-variant-row]').length >= 8) {
        toast('A product can have up to 8 sizes or options.', 'error');
        return;
      }
      variantList.insertAdjacentHTML('beforeend', variantRowHtml({}));
      const rows = variantList.querySelectorAll('[data-variant-row]');
      const firstInput = rows[rows.length - 1].querySelector('[data-variant-field="label"]');
      if (firstInput) firstInput.focus();
    });

    function collect() {
      const variantRows = $$('[data-variant-row]', variantList);
      const collectedVariants = variantRows.map((row) => {
        const read = (key) => {
          const el = row.querySelector(`[data-variant-field="${key}"]`);
          return el ? String(el.value || '').trim() : '';
        };
        return {
          id: row.dataset.id ? Number(row.dataset.id) : undefined,
          label: read('label'),
          ml: read('ml'),
          price: read('price'),
          stock: read('stock'),
          sku: read('sku'),
        };
      });
      const rawColor = colorText.value.trim();
      return {
        name: fieldValue('name'),
        slug: fieldValue('slug'),
        type: fieldValue('type'),
        status: fieldValue('status'),
        mood: typeSelect.value === 'perfume' ? fieldValue('mood') : '',
        for_whom: fieldValue('for_whom'),
        tagline: fieldValue('tagline'),
        description: fieldValue('description'),
        top_notes: fieldValue('top_notes'),
        heart_notes: fieldValue('heart_notes'),
        base_notes: fieldValue('base_notes'),
        longevity: fieldValue('longevity'),
        how_to_wear: fieldValue('how_to_wear'),
        bottle_color: HEX_RE.test(rawColor) ? rawColor.toUpperCase() : picker.value.toUpperCase(),
        badge: fieldValue('badge'),
        image: fieldValue('image'),
        gallery: fieldValue('gallery').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        is_bestseller: fieldChecked('is_bestseller'),
        is_discovery_set: fieldChecked('is_discovery_set'),
        variants: collectedVariants.map((variant) => {
          const payload = { label: variant.label, sku: variant.sku };
          if (variant.id) payload.id = variant.id;
          if (variant.ml !== '') payload.ml = Number(variant.ml);
          else payload.ml = '';
          payload.price = variant.price === '' ? '' : Number(variant.price);
          payload.stock = variant.stock === '' ? '' : Number(variant.stock);
          return payload;
        }),
      };
    }

    function validate(payload) {
      if (!payload.name) return { message: 'Product name is required.', focus: nameInput };
      if (!payload.variants.length) return { message: 'Add at least one size or option.' };
      for (let i = 0; i < payload.variants.length; i += 1) {
        const variant = payload.variants[i];
        const row = $$('[data-variant-row]', variantList)[i];
        if (!variant.label) return { message: `Size ${i + 1}: label is required.`, focus: row.querySelector('[data-variant-field="label"]') };
        if (!Number.isFinite(variant.price) || variant.price <= 0) return { message: `“${variant.label}”: enter a price greater than 0.`, focus: row.querySelector('[data-variant-field="price"]') };
        if (!Number.isFinite(variant.stock) || variant.stock < 0) return { message: `“${variant.label}”: stock must be 0 or more.`, focus: row.querySelector('[data-variant-field="stock"]') };
        if (variant.ml !== '' && (!Number.isFinite(variant.ml) || variant.ml < 0)) return { message: `“${variant.label}”: volume must be 0 or more.`, focus: row.querySelector('[data-variant-field="ml"]') };
      }
      return null;
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      showError('');
      const payload = collect();
      const validationError = validate(payload);
      if (validationError) {
        showError(validationError.message);
        toast(validationError.message, 'error');
        if (validationError.focus) validationError.focus.focus();
        return;
      }
      saveBtn.classList.add('is-loading');
      saveBtn.disabled = true;
      try {
        const data = isNew
          ? await api('/products', { method: 'POST', body: payload })
          : await api('/products/' + p.id, { method: 'PUT', body: payload });
        modal.close();
        toast(isNew ? `“${data.product.name}” was created.` : `“${data.product.name}” was saved.`);
        if (typeof onSaved === 'function') onSaved(data.product);
      } catch (error) {
        if (error && error.status === 401) return;
        showError(error.message || 'Could not save the product.');
        toast('Could not save the product. Please review the form.', 'error');
        saveBtn.classList.remove('is-loading');
        saveBtn.disabled = false;
      }
    });

    const deleteBtn = overlay.querySelector('[data-product-delete]');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        const ok = await confirm({
          title: 'Delete this product?',
          message: `<strong>${escapeHtml(p.name)}</strong> and its sizes will be permanently removed from the catalog. Existing orders keep their item details. This can’t be undone.`,
          confirmLabel: 'Delete product',
          danger: true,
        });
        if (!ok) return;
        deleteBtn.classList.add('is-loading');
        deleteBtn.disabled = true;
        try {
          await api('/products/' + p.id, { method: 'DELETE' });
          modal.close();
          toast(`“${p.name}” was deleted.`);
          if (typeof onDeleted === 'function') onDeleted(p);
        } catch (error) {
          if (error && error.status === 401) return;
          toast(error.message || 'Could not delete the product.', 'error');
          deleteBtn.classList.remove('is-loading');
          deleteBtn.disabled = false;
        }
      });
    }
  }

  Admin.routes.products = async function products(main, route, token) {
    let products = [];
    let editId = route.query.edit ? Number(route.query.edit) : 0;
    const filterFromUrl = ['all', 'active', 'draft'].includes(route.query.status) ? route.query.status : 'all';

    function listUrl(status) {
      return '#/products' + (status && status !== 'all' ? '?status=' + status : '');
    }

    function clearEditParam() {
      if (!editId) return;
      const current = route.query.status && route.query.status !== 'all' ? '?status=' + encodeURIComponent(route.query.status) : '';
      try {
        history.replaceState(null, '', '#/products' + current);
      } catch (error) {
        /* history may be unavailable in unusual embeds */
      }
    }

    async function reload() {
      const data = await api('/products');
      products = data.products;
    }

    function counts() {
      return {
        all: products.length,
        active: products.filter((p) => p.status === 'active').length,
        draft: products.filter((p) => p.status === 'draft').length,
      };
    }

    function rowsHtml(list, status) {
      if (!list.length) {
        const isFiltered = status === 'active' || status === 'draft';
        return `<tr><td colspan="6">${emptyState({
          iconName: 'products',
          title: isFiltered ? `No ${status} products` : 'No products yet',
          text: isFiltered ? 'Try another status tab, or add a new product.' : 'Add your first fragrance to open the Senfluve storefront.',
          action: `<button type="button" class="btn btn-primary btn-sm" data-new-product>${icon('plus', 14)} New product</button>`,
        })}</td></tr>`;
      }
      return list.map((p) => {
        const low = p.variants.filter((v) => v.stock <= 8).length;
        const out = p.variants.filter((v) => v.stock <= 0).length;
        const priceLabel = p.min_price === p.max_price ? fmtINR(p.min_price) : `${fmtINR(p.min_price)}–${fmtINR(p.max_price)}`;
        const search = [p.name, p.tagline, p.slug, p.mood, p.for_whom, p.status, p.type, ...p.variants.map((v) => v.sku)].join(' ').toLowerCase();
        return `
          <tr class="is-clickable" data-product-row data-search="${escapeHtml(search)}" data-href="edit:${p.id}">
            <td>
              <div class="table-product">
                <img src="${escapeHtml(p.cover_image)}" alt="" width="38" height="46" loading="lazy">
                <div class="table-product-text">
                  <span class="cell-main">${escapeHtml(p.name)}</span>
                  <span class="cell-sub">${escapeHtml(p.tagline || p.slug)}</span>
                </div>
              </div>
            </td>
            <td>
              <span class="cell-main">${p.type === 'set' ? 'Set / gift box' : 'Eau de parfum'}</span>
              <span class="cell-sub">${p.type === 'set' ? '—' : escapeHtml(p.mood || 'No mood')} · ${escapeHtml(p.for_whom)}</span>
            </td>
            <td>
              <span class="badge badge-${p.status === 'active' ? 'success' : 'neutral'}">${p.status === 'active' ? 'Active' : 'Draft'}</span>
              ${p.is_bestseller ? '<span class="badge badge-gold badge-plain" style="margin-left:4px">Bestseller</span>' : ''}
              ${p.is_discovery_set ? '<span class="badge badge-gold badge-plain" style="margin-left:4px">Discovery</span>' : ''}
            </td>
            <td class="num" style="text-align:left">
              <span class="cell-main">${fmtNum(p.total_stock)} in stock</span>
              <span class="cell-sub" style="${out || low ? 'color:var(--red-text)' : ''}">${out ? `${out} sold out` : low ? `${low} low stock` : `${p.variants.length} ${p.variants.length === 1 ? 'option' : 'options'}`}</span>
            </td>
            <td class="num">${priceLabel}</td>
            <td class="cell-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-product="${p.id}">${icon('edit', 13)} Edit</button>
              ${p.status === 'active' ? `<a class="btn btn-ghost btn-icon btn-sm" href="/product/${encodeURIComponent(p.slug)}" target="_blank" rel="noopener" aria-label="View ${escapeHtml(p.name)} on the storefront" title="View on storefront">${icon('external', 14)}</a>` : ''}
            </td>
          </tr>`;
      }).join('');
    }

    function paint() {
      const c = counts();
      const status = ['all', 'active', 'draft'].includes(filterFromUrl) ? filterFromUrl : 'all';
      const filtered = status === 'all' ? products : products.filter((p) => p.status === status);
      const tabs = [
        { key: 'all', label: 'All' },
        { key: 'active', label: 'Active' },
        { key: 'draft', label: 'Drafts' },
      ];

      main.innerHTML = `
        <div data-products-page>
        ${pageHead({
          title: 'Products',
          subtitle: `<strong>${fmtNum(c.all)}</strong> ${c.all === 1 ? 'product' : 'products'} · ${fmtNum(c.active)} active · ${fmtNum(c.draft)} draft · prices in INR`,
          actions: `<button type="button" class="btn btn-primary" data-new-product>${icon('plus', 15)} New product</button>`,
        })}
        <section class="card" aria-labelledby="products-table-title">
          <h2 class="sr-only" id="products-table-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Products</h2>
          <div class="filter-tabs" role="tablist" aria-label="Filter products by status">
            ${tabs.map((tab) => {
              const active = tab.key === status;
              return `<a class="filter-tab ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" href="${listUrl(tab.key)}">${tab.label}<span class="count-pill">${c[tab.key]}</span></a>`;
            }).join('')}
          </div>
          <div class="table-toolbar">
            <div class="search-field">${icon('search', 15)}<input type="search" data-products-search placeholder="Search products, moods or SKUs" aria-label="Search products" autocomplete="off"></div>
            <span class="spacer"></span>
            <span class="card-sub" data-products-toolbar-count>${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Product</th><th>Type</th><th>Status</th><th>Inventory</th><th class="num">Price</th><th class="cell-actions"><span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Actions</span></th></tr></thead>
              <tbody data-products-body>
                ${rowsHtml(filtered, status)}
                <tr data-products-nomatch hidden><td colspan="6">${emptyState({ iconName: 'search', title: 'No matching products', text: 'Try a different name, mood or SKU.' })}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-foot"><span data-products-foot>Showing ${filtered.length} of ${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}</span><span>Catalog · demo data</span></div>
        </section>
        </div>`;

      bind();
    }

    function openEditor(p) {
      openProductEditor(
        p,
        async () => {
          try {
            await reload();
          } catch (error) {
            toast(error.message || 'Could not refresh products.', 'error');
          }
          editId = 0;
          paint();
        },
        async () => {
          try {
            await reload();
          } catch (error) {
            toast(error.message || 'Could not refresh products.', 'error');
          }
          editId = 0;
          paint();
        }
      );
    }

    function bind() {
      const page = $('[data-products-page]', main);
      const searchInput = $('[data-products-search]', page);
      const body = $('[data-products-body]', page);
      const rows = body ? $$('[data-product-row]', body) : [];
      const noMatch = $('[data-products-nomatch]', page);
      const foot = $('[data-products-foot]', page);
      const toolbarCount = $('[data-products-toolbar-count]', page);
      const totalRows = rows.length;

      if (searchInput) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          let shown = 0;
          rows.forEach((row) => {
            const match = !q || row.dataset.search.includes(q);
            row.hidden = !match;
            if (match) shown += 1;
          });
          if (totalRows) {
            if (noMatch) noMatch.hidden = shown !== 0;
            foot.textContent = q ? `Showing ${shown} of ${totalRows} ${totalRows === 1 ? 'product' : 'products'}` : `Showing ${totalRows} of ${totalRows} ${totalRows === 1 ? 'product' : 'products'}`;
            toolbarCount.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${totalRows} ${totalRows === 1 ? 'product' : 'products'}`;
          }
        });
      }

      page.addEventListener('click', (event) => {
        const direct = event.target.closest('[data-edit-product]');
        if (direct) {
          const p = products.find((item) => item.id === Number(direct.dataset.editProduct));
          if (p) openEditor(p);
          return;
        }
        if (event.target.closest('[data-new-product]')) {
          openEditor(null);
          return;
        }
        if (event.target.closest('a, button')) return;
        const row = event.target.closest('[data-product-row]');
        if (row) {
          const p = products.find((item) => item.id === Number(row.dataset.href.replace('edit:', '')));
          if (p) openEditor(p);
        }
      });
    }

    await reload();
    if (!Admin.isCurrent(token)) return;
    paint();

    if (editId) {
      const product = products.find((p) => p.id === editId);
      if (product) {
        openEditor(product);
      } else {
        toast('Product not found. It may have been deleted.', 'error');
        clearEditParam();
      }
    } else if (route.query.edit) {
      clearEditParam();
    }
  };

  /* ═══════════════════════════════════════════════════════════════════
     CUSTOMERS
     ═══════════════════════════════════════════════════════════════════ */

  function customerOrdersHtml(customer) {
    if (!customer.orders.length) {
      return emptyState({ iconName: 'orders', title: 'No orders yet', text: 'When this customer places an order, it will appear here.' });
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Order</th><th>Placed</th><th>Payment</th><th>Fulfillment</th><th class="num">Items</th><th class="num">Total</th><th></th></tr></thead>
          <tbody>
            ${customer.orders.map((o) => `
              <tr>
                <td><a class="link" href="#/orders/${o.id}" data-modal-nav>${escapeHtml(o.order_number)}</a></td>
                <td><span class="cell-main" style="font-weight:500">${escapeHtml(fmtDate(o.created_at))}</span><span class="cell-sub">${escapeHtml(timeAgo(o.created_at))}</span></td>
                <td>${Admin.paymentBadge(o.payment_status)}</td>
                <td>${Admin.fulfillmentBadge(o.fulfillment_status)}</td>
                <td class="num">${fmtNum(o.item_count)}</td>
                <td class="num"><strong>${fmtINR(o.total)}</strong></td>
                <td class="cell-actions"><a class="btn btn-secondary btn-sm" href="#/orders/${o.id}" data-modal-nav>View</a></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function openCustomerModal(customer) {
    const registered = customer.is_registered;
    const badge = registered
      ? '<span class="badge badge-info">Registered account</span>'
      : '<span class="badge badge-neutral">Guest checkout</span>';
    const repeat = customer.order_count > 1 ? '<span class="badge badge-gold">Repeat buyer</span>' : '';
    const body = `
      <div class="customer-line" style="margin-bottom:14px">
        ${Admin.avatar(customer.name, 'avatar-lg')}
        <div class="row-main" style="gap:4px">
          <strong style="font-size:16px;white-space:normal">${escapeHtml(customer.name)}</strong>
          <div class="row row-wrap" style="gap:5px">${badge}${repeat}</div>
        </div>
      </div>
      <div class="customer-links" style="margin-bottom:14px">
        <a href="mailto:${escapeHtml(customer.email)}">${icon('mail', 14)} ${escapeHtml(customer.email)}</a>
        ${customer.phone ? `<a href="tel:${escapeHtml(customer.phone)}">${icon('phone', 14)} ${escapeHtml(customer.phone)}</a>` : ''}
      </div>
      <dl class="kv" style="margin-bottom:16px">
        <dt>Location</dt><dd>${escapeHtml(customer.location || 'Not provided')}</dd>
        <dt>Customer since</dt><dd>${escapeHtml(fmtDate(customer.customer_since))}</dd>
        <dt>Last order</dt><dd>${customer.last_order_at ? `${escapeHtml(fmtDate(customer.last_order_at))} · ${escapeHtml(timeAgo(customer.last_order_at))}` : 'No orders yet'}</dd>
        <dt>Orders placed</dt><dd>${fmtNum(customer.order_count)} ${customer.order_count === 1 ? 'order' : 'orders'}</dd>
        <dt>Lifetime spend</dt><dd><strong>${fmtINR(customer.total_spent)}</strong> <span class="text-muted">across valid demo orders</span></dd>
      </dl>
      <div class="row" style="justify-content:space-between;margin-bottom:6px">
        <h3 class="modal-section-title" style="margin-bottom:0">Order history</h3>
        <span class="card-sub">${customer.orders.length} ${customer.orders.length === 1 ? 'order' : 'orders'}</span>
      </div>
      ${customerOrdersHtml(customer)}
      <p class="field-hint" style="margin-top:10px">Lifetime spend excludes cancelled and refunded orders. Customer details come from their account and order history and can’t be edited in this demo.</p>`;

    const modal = openModal({
      title: customer.name,
      subtitle: registered ? 'Registered customer profile' : 'Guest customer profile',
      size: 'lg',
      body,
      footer: `<a class="btn btn-secondary foot-left" href="mailto:${escapeHtml(customer.email)}">${icon('mail', 15)} Email customer</a><button type="button" class="btn btn-primary" data-modal-close>Close</button>`,
    });
    modal.overlay.addEventListener('click', (event) => {
      if (event.target.closest('[data-modal-nav]')) modal.close();
    });
  }

  Admin.routes.customers = async function customers(main, route, token) {
    const data = await api('/customers');
    if (!Admin.isCurrent(token)) return;
    const customers = data.customers;
    const segment = ['all', 'registered', 'guest', 'repeat'].includes(route.query.segment) ? route.query.segment : 'all';
    const openEmail = String(route.query.open || '').trim().toLowerCase();

    const SEGMENT_FILTERS = {
      all: () => true,
      registered: (c) => c.is_registered,
      guest: (c) => !c.is_registered,
      repeat: (c) => c.order_count > 1,
    };
    const SEGMENTS = [
      { key: 'all', label: 'All customers' },
      { key: 'registered', label: 'Registered' },
      { key: 'guest', label: 'Guests' },
      { key: 'repeat', label: 'Repeat buyers' },
    ];
    const EMPTY_COPY = {
      all: ['No customers yet', 'Customers appear here after they create an account or place an order.'],
      registered: ['No registered customers', 'Customers who create an account on the storefront will show up here.'],
      guest: ['No guest customers', 'Guest checkout orders will show up here.'],
      repeat: ['No repeat buyers yet', 'Customers with more than one order will show up here.'],
    };

    function listUrl(seg) {
      return '#/customers' + (seg && seg !== 'all' ? '?segment=' + seg : '');
    }

    function clearOpenParam() {
      if (!route.query.open) return;
      const qs = route.query.segment && route.query.segment !== 'all' ? '?segment=' + encodeURIComponent(route.query.segment) : '';
      try {
        history.replaceState(null, '', '#/customers' + qs);
      } catch (error) {
        /* ignore */
      }
    }

    function paint() {
      const filtered = customers.filter(SEGMENT_FILTERS[segment]);
      const counts = Object.fromEntries(SEGMENTS.map((s) => [s.key, customers.filter(SEGMENT_FILTERS[s.key]).length]));
      const registeredCount = counts.registered;
      const repeatCount = counts.repeat;
      const validSpend = customers.reduce((sum, c) => sum + (Number(c.total_spent) || 0), 0);

      const rows = filtered.length
        ? filtered.map((c) => {
            const search = [c.name, c.email, c.phone, c.location, c.is_registered ? 'registered' : 'guest'].join(' ').toLowerCase();
            return `
              <tr class="is-clickable" data-customer-row data-email="${escapeHtml(c.email)}" data-search="${escapeHtml(search)}">
                <td>
                  <div class="customer-line">
                    ${Admin.avatar(c.name, 'avatar-sm')}
                    <div class="row-main">
                      <strong>${escapeHtml(c.name)} ${c.is_registered ? '<span class="badge badge-info badge-plain" style="margin-left:4px">Account</span>' : ''}</strong>
                      <small>${escapeHtml(c.email)}</small>
                    </div>
                  </div>
                </td>
                <td><span class="cell-main" style="font-weight:500">${escapeHtml(c.location || '—')}</span><span class="cell-sub">${escapeHtml(c.phone || 'No phone on file')}</span></td>
                <td class="num">${fmtNum(c.order_count)}${c.order_count > 1 ? ' <span class="badge badge-gold badge-plain">Repeat</span>' : ''}</td>
                <td class="num"><strong>${fmtINR(c.total_spent)}</strong></td>
                <td><span class="cell-main" style="font-weight:500">${c.last_order_at ? escapeHtml(timeAgo(c.last_order_at)) : '—'}</span><span class="cell-sub">${c.last_order_at ? escapeHtml(fmtDate(c.last_order_at)) : `Joined ${escapeHtml(fmtDate(c.customer_since))}`}</span></td>
                <td class="cell-actions"><button type="button" class="btn btn-secondary btn-sm" data-open-customer="${escapeHtml(c.email)}">View profile</button></td>
              </tr>`;
          }).join('')
        : `<tr><td colspan="6">${emptyState({
            iconName: 'customers',
            title: EMPTY_COPY[segment][0],
            text: EMPTY_COPY[segment][1],
            action: segment !== 'all' ? '<a class="btn btn-secondary btn-sm" href="#/customers">View all customers</a>' : '',
          })}</td></tr>`;

      main.innerHTML = `
        <div data-customers-page>
        ${pageHead({
          title: 'Customers',
          subtitle: `<strong>${fmtNum(customers.length)}</strong> ${customers.length === 1 ? 'customer' : 'customers'} · ${fmtNum(registeredCount)} with accounts · ${fmtNum(repeatCount)} repeat ${repeatCount === 1 ? 'buyer' : 'buyers'} · ${fmtINR(validSpend)} lifetime value`,
          actions: `<button type="button" class="btn btn-secondary" data-customers-refresh>${icon('refresh', 15)} Refresh</button>`,
        })}
        <section class="card" aria-labelledby="customers-table-title">
          <h2 class="sr-only" id="customers-table-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Customers</h2>
          <div class="filter-tabs" role="tablist" aria-label="Filter customers by type">
            ${SEGMENTS.map((s) => {
              const active = s.key === segment;
              return `<a class="filter-tab ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" href="${listUrl(s.key)}">${s.label}<span class="count-pill">${counts[s.key]}</span></a>`;
            }).join('')}
          </div>
          <div class="table-toolbar">
            <div class="search-field">${icon('search', 15)}<input type="search" data-customers-search placeholder="Search customers by name, email or city" aria-label="Search customers" autocomplete="off"></div>
            <span class="spacer"></span>
            <span class="card-sub" data-customers-toolbar-count>${filtered.length} ${filtered.length === 1 ? 'customer' : 'customers'}</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Customer</th><th>Location</th><th class="num">Orders</th><th class="num">Total spent</th><th>Last order</th><th class="cell-actions"><span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Actions</span></th></tr></thead>
              <tbody data-customers-body>
                ${rows}
                <tr data-customers-nomatch hidden><td colspan="6">${emptyState({ iconName: 'search', title: 'No matching customers', text: 'Try a different name, email address or city.' })}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-foot"><span data-customers-foot>Showing ${filtered.length} of ${filtered.length} ${filtered.length === 1 ? 'customer' : 'customers'}</span><span>Lifetime value counts valid demo orders</span></div>
        </section>
        </div>`;

      bind();
    }

    function bind() {
      const page = $('[data-customers-page]', main);
      const searchInput = $('[data-customers-search]', page);
      const rows = $$('[data-customer-row]', page);
      const noMatch = $('[data-customers-nomatch]', page);
      const foot = $('[data-customers-foot]', page);
      const toolbarCount = $('[data-customers-toolbar-count]', page);
      const totalRows = rows.length;

      if (searchInput) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          let shown = 0;
          rows.forEach((row) => {
            const match = !q || row.dataset.search.includes(q);
            row.hidden = !match;
            if (match) shown += 1;
          });
          if (totalRows) {
            if (noMatch) noMatch.hidden = shown !== 0;
            foot.textContent = q ? `Showing ${shown} of ${totalRows} ${totalRows === 1 ? 'customer' : 'customers'}` : `Showing ${totalRows} of ${totalRows} ${totalRows === 1 ? 'customer' : 'customers'}`;
            toolbarCount.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${totalRows} ${totalRows === 1 ? 'customer' : 'customers'}`;
          }
        });
      }

      page.addEventListener('click', (event) => {
        const openBtn = event.target.closest('[data-open-customer]');
        if (openBtn) {
          const customer = customers.find((c) => c.email.toLowerCase() === openBtn.dataset.openCustomer.toLowerCase());
          if (customer) openCustomerModal(customer);
          return;
        }
        if (event.target.closest('[data-customers-refresh]')) {
          Admin.refresh();
          return;
        }
        if (event.target.closest('a, button')) return;
        const row = event.target.closest('[data-customer-row]');
        if (row) {
          const customer = customers.find((c) => c.email.toLowerCase() === row.dataset.email.toLowerCase());
          if (customer) openCustomerModal(customer);
        }
      });
    }

    paint();

    if (openEmail) {
      const customer = customers.find((c) => c.email.toLowerCase() === openEmail);
      if (customer) {
        openCustomerModal(customer);
      } else {
        toast('Customer not found. They may not have placed an order yet.', 'error');
      }
      clearOpenParam();
    }
  };

  Admin.openProductEditor = openProductEditor;
})();
