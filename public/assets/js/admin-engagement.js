/* Senfluve Admin — reviews, messages and subscribers */
(function () {
  'use strict';
  const Admin = window.Admin;
  const { $, $$, escapeHtml, fmtDate, fmtDateTime, timeAgo } = Admin.utils;
  const { icon, pageHead, emptyState, confirm, openModal, toast, api } = Admin;

  /* ═══════════════════════════════════════════════════════════════════
     REVIEWS
     ═══════════════════════════════════════════════════════════════════ */

  const REVIEW_FILTERS = {
    all: { label: 'All', test: () => true, empty: ['No reviews yet', 'Write a review to show social proof on the storefront and product pages.'] },
    published: { label: 'Published', test: (r) => r.status === 'published', empty: ['No published reviews', 'Publish a hidden review to show it on the storefront.'] },
    hidden: { label: 'Hidden', test: (r) => r.status === 'hidden', empty: ['No hidden reviews', 'Unpublish a review to hide it from the storefront without deleting it.'] },
    featured: { label: 'Featured', test: (r) => Boolean(r.featured), empty: ['No featured reviews', 'Feature a published review to give it priority in the storefront carousel.'] },
  };

  function openReviewEditor(review, onSaved) {
    const isNew = !review;
    const r = review || { product_id: '', author: '', location: '', rating: 5, title: '', body: '', status: 'published', featured: false };

    return (async function open() {
      let products = [];
      try {
        const data = await api('/reviews');
        products = data.products;
      } catch (error) {
        if (error && error.status === 401) return;
        toast(error.message || 'Could not load products for the review form.', 'error');
        return;
      }

      const body = `
        <form id="review-edit-form" novalidate>
          <div class="error-banner" data-review-error role="alert" tabindex="-1" hidden>${icon('alert', 16)}<span></span></div>
          <div class="form-grid form-grid-2">
            ${isNew ? `
              <div class="field">
                <label for="review-author">Reviewer name <span class="opt">required</span></label>
                <input class="input" id="review-author" name="author" type="text" maxlength="80" autocomplete="off" placeholder="e.g. Demo Reviewer" value="${escapeHtml(r.author || '')}">
              </div>
              <div class="field">
                <label for="review-location">Location <span class="opt">optional</span></label>
                <input class="input" id="review-location" name="location" type="text" maxlength="80" autocomplete="off" placeholder="e.g. Pune" value="${escapeHtml(r.location || '')}">
              </div>
              <div class="field field-full">
                <label for="review-product">Product</label>
                <select class="select" id="review-product" name="product_id">
                  <option value="">General store review (no product)</option>
                  ${products.map((p) => `<option value="${p.id}" ${Number(r.product_id) === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
                </select>
                <span class="field-hint">Choose the fragrance this review is about, or leave it as a general store review.</span>
              </div>` : `
              <div class="field field-full">
                <div class="muted-box">
                  <strong style="color:var(--text)">${escapeHtml(r.author || 'Reviewer')}</strong>${r.location ? ` · ${escapeHtml(r.location)}` : ''}<br>
                  ${r.product_name ? `Review for ${escapeHtml(r.product_name)}` : 'General store review'}<br>
                  <span style="font-size:11.5px">Reviewer and product can’t be changed after posting. Delete and recreate the review to change them.</span>
                </div>
              </div>`}
            <div class="field">
              <label for="review-rating">Rating</label>
              <select class="select" id="review-rating" name="rating">
                ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${Number(r.rating) === n ? 'selected' : ''}>${n} ${n === 1 ? 'star' : 'stars'}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="review-status">Status</label>
              <select class="select" id="review-status" name="status">
                <option value="published" ${r.status !== 'hidden' ? 'selected' : ''}>Published — visible on storefront</option>
                <option value="hidden" ${r.status === 'hidden' ? 'selected' : ''}>Hidden — admin only</option>
              </select>
            </div>
            <div class="field field-full">
              <label for="review-title">Headline <span class="opt">optional</span></label>
              <input class="input" id="review-title" name="title" type="text" maxlength="120" placeholder="e.g. My new everyday scent" value="${escapeHtml(r.title || '')}">
            </div>
            <div class="field field-full">
              <label for="review-body">Review <span class="opt">required</span></label>
              <textarea class="textarea" id="review-body" name="body" maxlength="1200" rows="5" placeholder="What did they love about it? Keep it honest and specific.">${escapeHtml(r.body || '')}</textarea>
            </div>
          </div>
          <label class="checkbox" style="margin-top:2px">
            <input type="checkbox" id="review-featured" name="featured" ${r.featured ? 'checked' : ''}>
            <span><strong>Feature this review</strong><small>Featured reviews are prioritised in the homepage carousel. Feature only reviews that are published.</small></span>
          </label>
        </form>`;

      const modal = openModal({
        title: isNew ? 'Write a review' : 'Edit review',
        subtitle: isNew ? 'Add a demo review for the storefront.' : 'Demo moderation · changes go live immediately.',
        size: 'md',
        body,
        footer: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="submit" form="review-edit-form" class="btn btn-primary" data-review-save>${icon('check', 15)} ${isNew ? 'Publish review' : 'Save changes'}</button>`,
        initialFocus: isNew ? '#review-author' : '#review-rating',
      });

      const overlay = modal.overlay;
      const form = overlay.querySelector('#review-edit-form');
      const errorBox = overlay.querySelector('[data-review-error]');
      const saveBtn = overlay.querySelector('[data-review-save]');

      function showError(message) {
        errorBox.hidden = !message;
        errorBox.querySelector('span').textContent = message || '';
        if (message) errorBox.focus({ preventScroll: true });
      }

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showError('');
        const val = (name) => {
          const el = form.elements.namedItem(name);
          return el ? String(el.value || '').trim() : '';
        };
        const rating = Number(val('rating'));
        const bodyText = val('body');
        const payload = {
          rating,
          title: val('title'),
          body: bodyText,
          status: val('status'),
          featured: Boolean(form.elements.namedItem('featured') && form.elements.namedItem('featured').checked),
        };
        if (isNew) {
          payload.author = val('author');
          payload.location = val('location');
          const productValue = val('product_id');
          payload.product_id = productValue ? Number(productValue) : null;
          if (!payload.author) {
            showError('Reviewer name is required.');
            form.elements.namedItem('author').focus();
            return;
          }
        }
        if (bodyText.length < 5) {
          showError('Write at least a short sentence for the review.');
          form.elements.namedItem('body').focus();
          return;
        }
        if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
          showError('Choose a rating between 1 and 5 stars.');
          return;
        }
        saveBtn.classList.add('is-loading');
        saveBtn.disabled = true;
        try {
          if (isNew) await api('/reviews', { method: 'POST', body: payload });
          else await api('/reviews/' + r.id, { method: 'PATCH', body: payload });
          modal.close();
          toast(isNew ? 'Review added.' : 'Review saved.');
          if (typeof onSaved === 'function') onSaved();
        } catch (error) {
          if (error && error.status === 401) return;
          showError(error.message || 'Could not save the review.');
          saveBtn.classList.remove('is-loading');
          saveBtn.disabled = false;
        }
      });
    })();
  }

  Admin.routes.reviews = async function reviews(main, route, token) {
    let data = await api('/reviews');
    if (!Admin.isCurrent(token)) return;
    let reviewsList = data.reviews;
    let products = data.products;
    const filter = REVIEW_FILTERS[route.query.filter] ? route.query.filter : 'all';
    const filterDef = REVIEW_FILTERS[filter];

    function filterUrl(key) {
      return '#/reviews' + (key && key !== 'all' ? '?filter=' + key : '');
    }

    function filteredList() {
      return reviewsList.filter(filterDef.test);
    }

    async function reload() {
      const fresh = await api('/reviews');
      reviewsList = fresh.reviews;
      products = fresh.products;
      paint();
    }

    function paint() {
      const counts = Object.fromEntries(Object.keys(REVIEW_FILTERS).map((key) => [key, reviewsList.filter(REVIEW_FILTERS[key].test).length]));
      const list = filteredList();
      const published = counts.published;

      const itemsHtml = list.length
        ? list.map((r) => {
            const search = [r.author, r.location, r.title, r.body, r.product_name, r.status].join(' ').toLowerCase();
            const isPublished = r.status === 'published';
            return `
              <article class="review-item" data-review-item data-id="${r.id}" data-search="${escapeHtml(search)}">
                <div>
                  <div class="review-head">
                    ${Admin.starsHtml(r.rating)}
                    <strong>${escapeHtml(r.author)}</strong>
                    ${isPublished ? '<span class="badge badge-success">Published</span>' : '<span class="badge badge-neutral">Hidden</span>'}
                    ${r.featured ? '<span class="badge badge-gold">Featured</span>' : ''}
                  </div>
                  ${r.title ? `<h3 class="review-title">${escapeHtml(r.title)}</h3>` : ''}
                  <p class="review-body">${escapeHtml(r.body)}</p>
                  <p class="review-meta">${r.product_name ? `On ${escapeHtml(r.product_name)}` : 'General store review'}${r.location ? ` · ${escapeHtml(r.location)}` : ''} · ${escapeHtml(fmtDate(r.created_at))}</p>
                </div>
                <div class="review-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-review-toggle-status="${r.id}">${isPublished ? 'Unpublish' : 'Publish'}</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-review-toggle-featured="${r.id}">${r.featured ? 'Unfeature' : 'Feature'}</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-review-edit="${r.id}">${icon('edit', 13)} Edit</button>
                  <button type="button" class="btn btn-danger-outline btn-sm btn-icon" data-review-delete="${r.id}" aria-label="Delete review by ${escapeHtml(r.author)}" title="Delete review">${icon('trash', 14)}</button>
                </div>
              </article>`;
          }).join('')
        : emptyState({
            iconName: 'reviews',
            title: filterDef.empty[0],
            text: filterDef.empty[1],
            action: filter !== 'all' ? '<a class="btn btn-secondary btn-sm" href="#/reviews">View all reviews</a>' : `<button type="button" class="btn btn-primary btn-sm" data-new-review>${icon('plus', 14)} Write a review</button>`,
          });

      main.innerHTML = `
        <div data-reviews-page>
          ${pageHead({
            title: 'Reviews',
            subtitle: `<strong>${counts.published}</strong> published · ${counts.hidden} hidden · ${counts.featured} featured · shown on the homepage and product pages`,
            actions: `<button type="button" class="btn btn-primary" data-new-review>${icon('plus', 15)} Write a review</button>`,
          })}
          <section class="card" aria-labelledby="reviews-list-title">
            <h2 class="sr-only" id="reviews-list-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Customer reviews</h2>
            <div class="filter-tabs" role="tablist" aria-label="Filter reviews">
              ${Object.entries(REVIEW_FILTERS).map(([key, def]) => {
                const active = key === filter;
                return `<a class="filter-tab ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" href="${filterUrl(key)}">${def.label}<span class="count-pill">${counts[key]}</span></a>`;
              }).join('')}
            </div>
            <div class="table-toolbar">
              <div class="search-field">${icon('search', 15)}<input type="search" data-reviews-search placeholder="Search reviews by author, product or text" aria-label="Search reviews" autocomplete="off"></div>
              <span class="spacer"></span>
              <span class="card-sub" data-reviews-toolbar-count>${list.length} ${list.length === 1 ? 'review' : 'reviews'}</span>
            </div>
            <div data-reviews-list>${itemsHtml}</div>
            <div data-reviews-nomatch hidden>${emptyState({ iconName: 'search', title: 'No matching reviews', text: 'Try a different author, product or phrase.' })}</div>
            <div class="table-foot"><span data-reviews-foot>Showing ${list.length} of ${list.length} ${list.length === 1 ? 'review' : 'reviews'}</span><span>Demo reviews · published reviews appear on the storefront</span></div>
          </section>
        </div>`;
      bind();
    }

    function bind() {
      const page = $('[data-reviews-page]', main);
      if (!page) return;
      const searchInput = $('[data-reviews-search]', page);
      const listWrap = $('[data-reviews-list]', page);
      const items = listWrap ? $$('[data-review-item]', listWrap) : [];
      const noMatch = $('[data-reviews-nomatch]', page);
      const foot = $('[data-reviews-foot]', page);
      const toolbarCount = $('[data-reviews-toolbar-count]', page);
      const total = items.length;

      if (searchInput && total) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          let shown = 0;
          items.forEach((item) => {
            const match = !q || item.dataset.search.includes(q);
            item.hidden = !match;
            if (match) shown += 1;
          });
          noMatch.hidden = shown !== 0;
          foot.textContent = q ? `Showing ${shown} of ${total} ${total === 1 ? 'review' : 'reviews'}` : `Showing ${total} of ${total} ${total === 1 ? 'review' : 'reviews'}`;
          toolbarCount.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${total} ${total === 1 ? 'review' : 'reviews'}`;
        });
      }

      page.addEventListener('click', async (event) => {
        const newBtn = event.target.closest('[data-new-review]');
        if (newBtn) {
          openReviewEditor(null, async () => {
            try {
              await reload();
            } catch (error) {
              toast(error.message || 'Could not refresh reviews.', 'error');
            }
          });
          return;
        }

        const editBtn = event.target.closest('[data-review-edit]');
        if (editBtn) {
          const review = reviewsList.find((item) => item.id === Number(editBtn.dataset.reviewEdit));
          if (review) {
            openReviewEditor(review, async () => {
              try {
                await reload();
              } catch (error) {
                toast(error.message || 'Could not refresh reviews.', 'error');
              }
            });
          }
          return;
        }

        const statusBtn = event.target.closest('[data-review-toggle-status]');
        if (statusBtn) {
          const review = reviewsList.find((item) => item.id === Number(statusBtn.dataset.reviewToggleStatus));
          if (!review) return;
          const nextStatus = review.status === 'published' ? 'hidden' : 'published';
          statusBtn.disabled = true;
          try {
            const result = await api('/reviews/' + review.id, { method: 'PATCH', body: { status: nextStatus } });
            Object.assign(review, result.review);
            paint();
            toast(nextStatus === 'published' ? 'Review published.' : 'Review unpublished and hidden from the storefront.');
          } catch (error) {
            if (error && error.status === 401) return;
            statusBtn.disabled = false;
            toast(error.message || 'Could not update the review.', 'error');
          }
          return;
        }

        const featureBtn = event.target.closest('[data-review-toggle-featured]');
        if (featureBtn) {
          const review = reviewsList.find((item) => item.id === Number(featureBtn.dataset.reviewToggleFeatured));
          if (!review) return;
          const nextFeatured = !review.featured;
          featureBtn.disabled = true;
          try {
            const result = await api('/reviews/' + review.id, { method: 'PATCH', body: { featured: nextFeatured } });
            Object.assign(review, result.review);
            paint();
            toast(nextFeatured ? 'Review featured.' : 'Review removed from featured.');
          } catch (error) {
            if (error && error.status === 401) return;
            featureBtn.disabled = false;
            toast(error.message || 'Could not update the review.', 'error');
          }
          return;
        }

        const deleteBtn = event.target.closest('[data-review-delete]');
        if (deleteBtn) {
          const review = reviewsList.find((item) => item.id === Number(deleteBtn.dataset.reviewDelete));
          if (!review) return;
          const ok = await confirm({
            title: 'Delete this review?',
            message: `The review by <strong>${escapeHtml(review.author)}</strong> will be permanently removed from the storefront and admin. This can’t be undone.`,
            confirmLabel: 'Delete review',
            danger: true,
          });
          if (!ok) return;
          deleteBtn.disabled = true;
          try {
            await api('/reviews/' + review.id, { method: 'DELETE' });
            reviewsList = reviewsList.filter((item) => item.id !== review.id);
            paint();
            toast('Review deleted.');
          } catch (error) {
            if (error && error.status === 401) return;
            deleteBtn.disabled = false;
            toast(error.message || 'Could not delete the review.', 'error');
          }
        }
      });
    }

    paint();
  };

  /* ═══════════════════════════════════════════════════════════════════
     MESSAGES
     ═══════════════════════════════════════════════════════════════════ */

  const MESSAGE_FILTERS = {
    all: { label: 'All', test: () => true, empty: ['No messages yet', 'Enquiries sent through the storefront contact form will arrive here.'] },
    new: { label: 'New', test: (m) => m.status === 'new', empty: ['No new messages', 'You’re all caught up. New contact form enquiries will appear here.'] },
    read: { label: 'Read', test: (m) => m.status === 'read', empty: ['No read messages', 'Mark a new message as read to move it here.'] },
    closed: { label: 'Closed', test: (m) => m.status === 'closed', empty: ['No closed messages', 'Close a message once you’ve replied and it’s resolved.'] },
  };
  const MESSAGE_BADGES = {
    new: ['badge-gold', 'New'],
    read: ['badge-info', 'Read'],
    closed: ['badge-neutral', 'Closed'],
  };

  function messageBadge(status) {
    const [tone, label] = MESSAGE_BADGES[status] || ['badge-neutral', Admin.utils.titleCase(status)];
    return `<span class="badge ${tone}">${label}</span>`;
  }

  Admin.routes.messages = async function messages(main, route, token) {
    const data = await api('/messages');
    if (!Admin.isCurrent(token)) return;
    let messagesList = data.messages;
    const filter = MESSAGE_FILTERS[route.query.filter] ? route.query.filter : 'all';
    const filterDef = MESSAGE_FILTERS[filter];

    function updateBadge() {
      Admin.updateNavBadge('messages', messagesList.filter((m) => m.status === 'new').length, true);
    }
    updateBadge();

    function filterUrl(key) {
      return '#/messages' + (key && key !== 'all' ? '?filter=' + key : '');
    }

    async function reload() {
      const fresh = await api('/messages');
      messagesList = fresh.messages;
      updateBadge();
      paint();
    }

    function actionsFor(m) {
      const emailHref = `mailto:${escapeHtml(m.email)}?subject=${encodeURIComponent('Re: your message to Senfluve')}`;
      let statusButtons = '';
      if (m.status === 'new') {
        statusButtons = `
          <button type="button" class="btn btn-primary btn-sm" data-msg-status="read" data-msg-id="${m.id}">${icon('check', 14)} Mark as read</button>
          <button type="button" class="btn btn-secondary btn-sm" data-msg-status="closed" data-msg-id="${m.id}">Close</button>`;
      } else if (m.status === 'read') {
        statusButtons = `
          <button type="button" class="btn btn-primary btn-sm" data-msg-status="closed" data-msg-id="${m.id}">${icon('check', 14)} Mark as closed</button>
          <button type="button" class="btn btn-secondary btn-sm" data-msg-status="new" data-msg-id="${m.id}">Mark as unread</button>`;
      } else {
        statusButtons = `
          <button type="button" class="btn btn-secondary btn-sm" data-msg-status="new" data-msg-id="${m.id}">${icon('undo', 14)} Reopen</button>`;
      }
      return `
        ${statusButtons}
        <a class="btn btn-secondary btn-sm" href="${emailHref}">${icon('mail', 14)} Reply by email</a>
        <button type="button" class="btn btn-danger-outline btn-sm btn-icon" data-msg-delete="${m.id}" aria-label="Delete message from ${escapeHtml(m.name)}" title="Delete message">${icon('trash', 14)}</button>`;
    }

    function paint() {
      const counts = Object.fromEntries(Object.keys(MESSAGE_FILTERS).map((key) => [key, messagesList.filter(MESSAGE_FILTERS[key].test).length]));
      const list = messagesList.filter(filterDef.test);

      const itemsHtml = list.length
        ? list.map((m) => {
            const search = [m.name, m.email, m.phone, m.order_number, m.message, m.status].join(' ').toLowerCase();
            return `
              <article class="message-item" data-message-item data-search="${escapeHtml(search)}">
                <div class="message-main">
                  <div class="message-head">
                    <strong>${escapeHtml(m.name)}</strong>
                    ${messageBadge(m.status)}
                    <span class="message-date">${escapeHtml(fmtDateTime(m.created_at))} · ${escapeHtml(timeAgo(m.created_at))}</span>
                  </div>
                  <div class="message-contact">
                    <a href="mailto:${escapeHtml(m.email)}">${icon('mail', 13)} ${escapeHtml(m.email)}</a>
                    ${m.phone ? `<a href="tel:${escapeHtml(m.phone)}">${icon('phone', 13)} ${escapeHtml(m.phone)}</a>` : ''}
                    ${m.order_number ? `<a href="#/search?q=${encodeURIComponent(m.order_number)}">${icon('package', 13)} Order ${escapeHtml(m.order_number)}</a>` : ''}
                  </div>
                  <p class="message-text">${escapeHtml(m.message)}</p>
                  <div class="message-foot">${actionsFor(m)}</div>
                </div>
              </article>`;
          }).join('')
        : emptyState({
            iconName: 'messages',
            title: filterDef.empty[0],
            text: filterDef.empty[1],
            action: filter !== 'all' ? '<a class="btn btn-secondary btn-sm" href="#/messages">View all messages</a>' : '',
          });

      main.innerHTML = `
        <div data-messages-page>
          ${pageHead({
            title: 'Messages',
            subtitle: `<strong>${counts.new}</strong> new · ${counts.read} read · ${counts.closed} closed · enquiries from the storefront contact form`,
            actions: `<button type="button" class="btn btn-secondary" data-messages-refresh>${icon('refresh', 15)} Refresh</button>`,
          })}
          <section class="card" aria-labelledby="messages-list-title">
            <h2 class="sr-only" id="messages-list-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Contact messages</h2>
            <div class="filter-tabs" role="tablist" aria-label="Filter messages by status">
              ${Object.entries(MESSAGE_FILTERS).map(([key, def]) => {
                const active = key === filter;
                return `<a class="filter-tab ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" href="${filterUrl(key)}">${def.label}<span class="count-pill">${counts[key]}</span></a>`;
              }).join('')}
            </div>
            <div class="table-toolbar">
              <div class="search-field">${icon('search', 15)}<input type="search" data-messages-search placeholder="Search messages by name, email or order" aria-label="Search messages" autocomplete="off"></div>
              <span class="spacer"></span>
              <span class="card-sub" data-messages-toolbar-count>${list.length} ${list.length === 1 ? 'message' : 'messages'}</span>
            </div>
            <div data-messages-list>${itemsHtml}</div>
            <div data-messages-nomatch hidden>${emptyState({ iconName: 'search', title: 'No matching messages', text: 'Try a different name, email address or order number.' })}</div>
            <div class="table-foot"><span data-messages-foot>Showing ${list.length} of ${list.length} ${list.length === 1 ? 'message' : 'messages'}</span><span>Demo enquiries · replies are sent from your own email app</span></div>
          </section>
        </div>`;
      bind();
    }

    function bind() {
      const page = $('[data-messages-page]', main);
      if (!page) return;
      const searchInput = $('[data-messages-search]', page);
      const listWrap = $('[data-messages-list]', page);
      const items = listWrap ? $$('[data-message-item]', listWrap) : [];
      const noMatch = $('[data-messages-nomatch]', page);
      const foot = $('[data-messages-foot]', page);
      const toolbarCount = $('[data-messages-toolbar-count]', page);
      const total = items.length;

      if (searchInput && total) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          let shown = 0;
          items.forEach((item) => {
            const match = !q || item.dataset.search.includes(q);
            item.hidden = !match;
            if (match) shown += 1;
          });
          noMatch.hidden = shown !== 0;
          foot.textContent = q ? `Showing ${shown} of ${total} ${total === 1 ? 'message' : 'messages'}` : `Showing ${total} of ${total} ${total === 1 ? 'message' : 'messages'}`;
          toolbarCount.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${total} ${total === 1 ? 'message' : 'messages'}`;
        });
      }

      page.addEventListener('click', async (event) => {
        if (event.target.closest('[data-messages-refresh]')) {
          const btn = event.target.closest('[data-messages-refresh]');
          btn.classList.add('is-loading');
          btn.disabled = true;
          try {
            await reload();
          } catch (error) {
            if (error && error.status === 401) return;
            btn.classList.remove('is-loading');
            btn.disabled = false;
            toast(error.message || 'Could not refresh messages.', 'error');
          }
          return;
        }

        const statusBtn = event.target.closest('[data-msg-status]');
        if (statusBtn) {
          const message = messagesList.find((item) => item.id === Number(statusBtn.dataset.msgId));
          if (!message) return;
          const previous = message.status;
          const next = statusBtn.dataset.msgStatus;
          statusBtn.disabled = true;
          try {
            const result = await api('/messages/' + message.id, { method: 'PATCH', body: { status: next } });
            Object.assign(message, result.message);
            updateBadge();
            paint();
            const labels = {
              read: 'Message marked as read.',
              closed: 'Message closed.',
              new: previous === 'closed' ? 'Message reopened.' : 'Message marked as unread.',
            };
            toast(labels[next] || 'Message updated.');
          } catch (error) {
            if (error && error.status === 401) return;
            statusBtn.disabled = false;
            toast(error.message || 'Could not update the message.', 'error');
          }
          return;
        }

        const deleteBtn = event.target.closest('[data-msg-delete]');
        if (deleteBtn) {
          const message = messagesList.find((item) => item.id === Number(deleteBtn.dataset.msgDelete));
          if (!message) return;
          const ok = await confirm({
            title: 'Delete this message?',
            message: `The message from <strong>${escapeHtml(message.name)}</strong> will be permanently removed. This can’t be undone.`,
            confirmLabel: 'Delete message',
            danger: true,
          });
          if (!ok) return;
          deleteBtn.disabled = true;
          try {
            await api('/messages/' + message.id, { method: 'DELETE' });
            messagesList = messagesList.filter((item) => item.id !== message.id);
            updateBadge();
            paint();
            toast('Message deleted.');
          } catch (error) {
            if (error && error.status === 401) return;
            deleteBtn.disabled = false;
            toast(error.message || 'Could not delete the message.', 'error');
          }
        }
      });
    }

    paint();
  };

  /* ═══════════════════════════════════════════════════════════════════
     SUBSCRIBERS
     ═══════════════════════════════════════════════════════════════════ */

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall through to legacy path */
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  Admin.routes.subscribers = async function subscribers(main, route, token) {
    const data = await api('/subscribers');
    if (!Admin.isCurrent(token)) return;
    let list = data.subscribers;

    function paint() {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const newThisMonth = list.filter((s) => {
        const d = Admin.utils.parseDate(s.created_at);
        return d && d >= monthStart;
      }).length;

      const rows = list.length
        ? list.map((s) => `
            <tr data-subscriber-row data-id="${s.id}" data-search="${escapeHtml(String(s.email).toLowerCase())}">
              <td>
                <div class="customer-line">
                  <span class="avatar avatar-sm" aria-hidden="true">${icon('mail', 13)}</span>
                  <span class="cell-main" style="font-weight:600;overflow-wrap:anywhere">${escapeHtml(s.email)}</span>
                </div>
              </td>
              <td><span class="cell-main" style="font-weight:500">${escapeHtml(fmtDate(s.created_at))}</span><span class="cell-sub">${escapeHtml(timeAgo(s.created_at))}</span></td>
              <td class="cell-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-copy-email="${escapeHtml(s.email)}">${icon('copy', 13)} Copy</button>
                <button type="button" class="btn btn-danger-outline btn-sm btn-icon" data-delete-subscriber="${s.id}" data-email="${escapeHtml(s.email)}" aria-label="Remove ${escapeHtml(s.email)} from subscribers" title="Remove subscriber">${icon('trash', 14)}</button>
              </td>
            </tr>`).join('')
        : `<tr><td colspan="3">${emptyState({ iconName: 'subscribers', title: 'No subscribers yet', text: 'When shoppers join the Senfluve letter from the storefront footer or homepage, their email addresses will appear here.' })}</td></tr>`;

      main.innerHTML = `
        <div data-subscribers-page>
          ${pageHead({
            title: 'Subscribers',
            subtitle: `<strong>${list.length}</strong> ${list.length === 1 ? 'person' : 'people'} on the Senfluve letter list · ${newThisMonth} new this month · demo list`,
            actions: `<button type="button" class="btn btn-secondary" data-copy-all ${list.length ? '' : 'disabled'}>${icon('copy', 15)} Copy all emails</button><button type="button" class="btn btn-secondary" data-subs-refresh>${icon('refresh', 15)} Refresh</button>`,
          })}
          <section class="card" aria-labelledby="subscribers-table-title">
            <h2 class="sr-only" id="subscribers-table-title" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Newsletter subscribers</h2>
            <div class="table-toolbar">
              <div class="search-field">${icon('search', 15)}<input type="search" data-subs-search placeholder="Search subscribers by email" aria-label="Search subscribers by email" autocomplete="off"></div>
              <span class="spacer"></span>
              <span class="card-sub" data-subs-toolbar-count>${list.length} ${list.length === 1 ? 'subscriber' : 'subscribers'}</span>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Email address</th><th>Subscribed</th><th class="cell-actions"><span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Actions</span></th></tr></thead>
                <tbody data-subs-body>
                  ${rows}
                  <tr data-subs-nomatch hidden><td colspan="3">${emptyState({ iconName: 'search', title: 'No matching subscribers', text: 'Try a different email address or domain.' })}</td></tr>
                </tbody>
              </table>
            </div>
            <div class="table-foot"><span data-subs-foot>Showing ${list.length} of ${list.length} ${list.length === 1 ? 'subscriber' : 'subscribers'}</span><span>Collected from the storefront newsletter forms</span></div>
          </section>
        </div>`;
      bind();
    }

    function bind() {
      const page = $('[data-subscribers-page]', main);
      if (!page) return;
      const searchInput = $('[data-subs-search]', page);
      const rows = $$('[data-subscriber-row]', page);
      const noMatch = $('[data-subs-nomatch]', page);
      const foot = $('[data-subs-foot]', page);
      const toolbarCount = $('[data-subs-toolbar-count]', page);
      const total = rows.length;

      if (searchInput && total) {
        searchInput.addEventListener('input', () => {
          const q = searchInput.value.trim().toLowerCase();
          let shown = 0;
          rows.forEach((row) => {
            const match = !q || row.dataset.search.includes(q);
            row.hidden = !match;
            if (match) shown += 1;
          });
          noMatch.hidden = shown !== 0;
          foot.textContent = q ? `Showing ${shown} of ${total} ${total === 1 ? 'subscriber' : 'subscribers'}` : `Showing ${total} of ${total} ${total === 1 ? 'subscriber' : 'subscribers'}`;
          toolbarCount.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${total} ${total === 1 ? 'subscriber' : 'subscribers'}`;
        });
      }

      page.addEventListener('click', async (event) => {
        const copyAllBtn = event.target.closest('[data-copy-all]');
        if (copyAllBtn) {
          if (!list.length) return;
          const ok = await copyText(list.map((s) => s.email).join(', '));
          toast(ok ? 'All subscriber emails copied to the clipboard.' : 'Could not copy automatically. Select the emails manually instead.', ok ? 'success' : 'error');
          return;
        }

        const copyBtn = event.target.closest('[data-copy-email]');
        if (copyBtn) {
          const ok = await copyText(copyBtn.dataset.copyEmail);
          toast(ok ? 'Email address copied.' : 'Could not copy automatically. Select the email manually instead.', ok ? 'success' : 'error');
          return;
        }

        const refreshBtn = event.target.closest('[data-subs-refresh]');
        if (refreshBtn) {
          refreshBtn.classList.add('is-loading');
          refreshBtn.disabled = true;
          try {
            const fresh = await api('/subscribers');
            list = fresh.subscribers;
            paint();
            toast('Subscribers refreshed.', 'info');
          } catch (error) {
            if (error && error.status === 401) return;
            refreshBtn.classList.remove('is-loading');
            refreshBtn.disabled = false;
            toast(error.message || 'Could not refresh subscribers.', 'error');
          }
          return;
        }

        const deleteBtn = event.target.closest('[data-delete-subscriber]');
        if (deleteBtn) {
          const email = deleteBtn.dataset.email || 'this subscriber';
          const ok = await confirm({
            title: 'Remove this subscriber?',
            message: `<strong>${escapeHtml(email)}</strong> will be removed from the Senfluve letter list. This can’t be undone.`,
            confirmLabel: 'Remove subscriber',
            danger: true,
          });
          if (!ok) return;
          deleteBtn.disabled = true;
          try {
            await api('/subscribers/' + deleteBtn.dataset.deleteSubscriber, { method: 'DELETE' });
            const id = Number(deleteBtn.dataset.deleteSubscriber);
            list = list.filter((s) => s.id !== id);
            paint();
            toast('Subscriber removed.');
          } catch (error) {
            if (error && error.status === 401) return;
            deleteBtn.disabled = false;
            toast(error.message || 'Could not remove the subscriber.', 'error');
          }
        }
      });
    }

    paint();
  };
})();
