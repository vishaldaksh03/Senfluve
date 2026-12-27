'use strict';

const { escapeHtml, formatINR, formatDate, formatDateTime, pluralize, truncate, stripTags } = require('../lib/util');
const {
  icon,
  stars,
  renderHero,
  renderProductMarquee,
  renderProductCard,
  renderNewsletter,
  pageShell,
} = require('./components');
const {
  listProducts,
  getBestsellers,
  getDiscoverySet,
  getRelated,
  getPublishedReviews,
  getPriceRange,
  MOODS,
  FOR_WHOM,
} = require('../lib/catalog');
const { POLICIES, POLICY_ORDER } = require('../content/policies');
const { showDemoCredentials } = require('../lib/content');

const MOOD_META = {
  Fresh: {
    color: '#9FB3A8',
    className: 'mood-fresh',
    number: '01',
    line: 'Clean, bright, weightless.',
    copy: 'Citrus, green leaves and sea air for mornings that start clear.',
  },
  Woody: {
    color: '#8B6B4A',
    className: 'mood-woody',
    number: '02',
    line: 'Grounded, smooth, assured.',
    copy: 'Cedar, vetiver and soft leather for a quiet sense of polish.',
  },
  Floral: {
    color: '#D8A7B1',
    className: 'mood-floral',
    number: '03',
    line: 'Soft, open, quietly romantic.',
    copy: 'Rose, peony and orange blossom, lifted by something unexpected.',
  },
  Warm: {
    color: '#C98A4B',
    className: 'mood-warm',
    number: '04',
    line: 'Golden, deep, made for evening.',
    copy: 'Amber, spice and vanilla for the hours that linger.',
  },
};

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

function shopUrl(params, overrides = {}) {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  for (const key of ['mood', 'for', 'sort', 'q']) {
    const value = merged[key];
    if (value && !(key === 'sort' && value === 'featured')) search.set(key, value);
  }
  const qs = search.toString();
  return `/shop${qs ? `?${qs}` : ''}`;
}

function sectionHeading({ eyebrow, title, accent = '', copy = '', link = null, align = 'split', id = '' }) {
  return `
  <div class="section-head section-head-${align} reveal">
    <div class="section-head-main">
      <span class="eyebrow">${escapeHtml(eyebrow)}</span>
      <h2 class="section-title" ${id ? `id="${escapeHtml(id)}"` : ''}>${escapeHtml(title)}${accent ? ` <em>${escapeHtml(accent)}</em>` : ''}</h2>
    </div>
    ${copy || link ? `<div class="section-head-side"><p>${escapeHtml(copy)}</p>${link ? `<a class="text-link text-link-arrow" href="${escapeHtml(link.href)}">${escapeHtml(link.label)} ${icon('arrow-up-right', 15)}</a>` : ''}</div>` : ''}
  </div>`;
}

function paymentBadge(status) {
  const map = {
    paid: ['success', 'Paid'],
    pending: ['warning', 'Payment pending'],
    refunded: ['neutral', 'Refunded'],
  };
  const [tone, label] = map[status] || ['neutral', status];
  return `<span class="badge badge-${tone}">${escapeHtml(label)}</span>`;
}

function fulfillmentBadge(status) {
  const map = {
    fulfilled: ['success', 'Fulfilled'],
    unfulfilled: ['warning', 'Unfulfilled'],
    cancelled: ['danger', 'Cancelled'],
  };
  const [tone, label] = map[status] || ['neutral', status];
  return `<span class="badge badge-${tone}">${escapeHtml(label)}</span>`;
}

function orderBadges(order) {
  return `<span class="badge-row">${paymentBadge(order.payment_status)}${fulfillmentBadge(order.fulfillment_status)}</span>`;
}

/* ───────────────────────────── HOME ───────────────────────────── */

function homePage({ site, cart, user, subscribed = false }) {
  const discovery = getDiscoverySet();
  const products = listProducts({ sort: 'featured' });
  const perfumes = products.filter((p) => p.type === 'perfume');
  const bestsellers = getBestsellers(4);
  const moodCounts = Object.fromEntries(MOODS.map((mood) => [mood, perfumes.filter((p) => p.mood === mood).length]));

  const featured = getPublishedReviews({ featuredOnly: true, limit: 3 });
  const latest = getPublishedReviews({ limit: 6 });
  const reviews = [];
  for (const review of [...featured, ...latest]) {
    if (reviews.length >= 3) break;
    if (!reviews.some((r) => r.id === review.id)) reviews.push(review);
  }
  const allPublished = getPublishedReviews();
  const avgRating = allPublished.length
    ? allPublished.reduce((sum, r) => sum + r.rating, 0) / allPublished.length
    : 0;

  const hero = renderHero({ site, slides: site.hero_slides });
  const marquee = renderProductMarquee(products, 'The full collection');

  const moodCards = MOODS.map((mood, index) => {
    const meta = MOOD_META[mood];
    return `
      <a class="mood-card ${meta.className} reveal" href="/shop?mood=${encodeURIComponent(mood)}" style="--delay:${index * 70}ms">
        <span class="mood-card-number">${meta.number}</span>
        <span class="mood-card-ornament" aria-hidden="true"></span>
        <span class="mood-card-art" aria-hidden="true">
          <img src="/media/mood/${mood.toLowerCase()}.svg" alt="" width="360" height="500" loading="lazy" decoding="async">
        </span>
        <span class="mood-card-copy">
          <span class="mood-card-kicker">${pluralize(moodCounts[mood], 'fragrance')}</span>
          <strong class="mood-card-title">${escapeHtml(mood)}</strong>
          <span class="mood-card-line">${escapeHtml(meta.line)}</span>
          <span class="mood-card-desc">${escapeHtml(meta.copy)}</span>
          <span class="mood-card-cta">Explore ${escapeHtml(mood)} ${icon('arrow-right', 16)}</span>
        </span>
      </a>`;
  }).join('');

  const moodsSection = `
    <section class="moods-section section" id="moods" aria-labelledby="moods-title">
      <div class="page-shell">
        ${sectionHeading({
          eyebrow: 'Shop by mood',
          title: 'Start with a',
          accent: 'feeling.',
          copy: 'Not sure of the name? Begin with the way you want to feel. Each mood opens a curated corner of the collection.',
          link: { href: '/shop', label: 'Shop all fragrances' },
          id: 'moods-title',
        })}
        <div class="mood-grid">${moodCards}</div>
      </div>
    </section>`;

  const bestsellerSection = `
    <section class="section bestsellers-section" id="bestsellers" aria-labelledby="bestsellers-title">
      <div class="page-shell">
        ${sectionHeading({
          eyebrow: 'Bestsellers',
          title: 'The ones you’ll',
          accent: 'reach for.',
          copy: 'Four signatures our customers keep coming back to — in a 20 ml to carry and a 50 ml to keep.',
          link: { href: '/shop', label: 'View the full collection' },
          id: 'bestsellers-title',
        })}
        <div class="product-grid product-grid-4">${bestsellers.map(renderProductCard).join('')}</div>
      </div>
    </section>`;

  const discoverySection = discovery
    ? `
    <section class="discovery-banner" aria-labelledby="discovery-title">
      <div class="page-shell">
        <div class="discovery-inner reveal">
          <div class="discovery-copy">
            <span class="eyebrow eyebrow-gold">${escapeHtml(discovery.badge || 'The Discovery Set')}</span>
            <h2 class="discovery-title" id="discovery-title">Ten scents. One beautiful way to <em>choose.</em></h2>
            <p>${escapeHtml(discovery.tagline)} Five 2 ml sample vials from across the collection, delivered to your door — so you can live with each scent before committing to a full bottle.</p>
            <ul class="discovery-points">
              <li>${icon('check', 15)} Five 2 ml sample vials</li>
              <li>${icon('check', 15)} Wear, compare and decide in your own time</li>
              <li>${icon('check', 15)} ${formatINR(discovery.min_price)} for the full set</li>
            </ul>
            <div class="discovery-actions">
              <a class="btn btn-gold" href="/product/${escapeHtml(discovery.slug)}">Shop the Discovery Set ${icon('arrow-right', 17)}</a>
              <span class="discovery-price">${formatINR(discovery.min_price)} <small>incl. taxes</small></span>
            </div>
          </div>
          <a class="discovery-art" href="/product/${escapeHtml(discovery.slug)}" aria-label="View the Discovery Set">
            <img src="${escapeHtml(discovery.cover_image)}" alt="${escapeHtml(discovery.name)} — five demo sample vials" width="800" height="1000" loading="lazy" decoding="async">
            <span class="discovery-art-tag">${icon('gift', 16)} Try five before you choose</span>
          </a>
        </div>
      </div>
    </section>`
    : '';

  const trustItems = [
    { iconName: 'clock', title: 'Long-lasting', copy: 'A considered eau de parfum finish that stays close, from morning meetings to late dinners.' },
    { iconName: 'droplet', title: 'Two sizes', copy: 'A 20 ml for your bag and a 50 ml for your shelf — the same scent, two ways to wear it.' },
    { iconName: 'users', title: 'For everyone', copy: 'Fragrances for men, women and everyone in between. Wear what feels like you.' },
    { iconName: 'pin', title: 'Made in India', copy: 'Imagined, blended and bottled with care in Pune, Maharashtra.' },
  ];
  const trustSection = `
    <section class="trust-section" aria-label="Why Senfluve">
      <div class="page-shell trust-grid">
        ${trustItems
          .map(
            (item, index) => `
          <div class="trust-item reveal" style="--delay:${index * 70}ms">
            <span class="trust-icon">${icon(item.iconName, 24)}</span>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.copy)}</p>
          </div>`
          )
          .join('')}
      </div>
    </section>`;

  const reviewsSection = reviews.length
    ? `
    <section class="section reviews-section" id="reviews" aria-labelledby="reviews-title">
      <div class="page-shell">
        <div class="reviews-head reveal">
          <div>
            <span class="eyebrow">Customer notes</span>
            <h2 class="section-title" id="reviews-title">Worn and <em>loved.</em></h2>
          </div>
          <div class="reviews-summary">
            <div class="reviews-score">${avgRating.toFixed(1)}</div>
            <div>
              ${stars(avgRating)}
              <p>Based on ${pluralize(allPublished.length, 'customer review')}</p>
            </div>
          </div>
        </div>
        <div class="review-grid">
          ${reviews
            .map(
              (review, index) => `
            <article class="review-card reveal" style="--delay:${index * 80}ms">
              <div class="review-card-top">${stars(review.rating)}<span class="review-quote-mark" aria-hidden="true">“</span></div>
              <h3>${escapeHtml(review.title || 'A note from a customer')}</h3>
              <p class="review-body">${escapeHtml(review.body)}</p>
              <footer class="review-footer">
                <span class="review-avatar" aria-hidden="true">${escapeHtml(review.author.slice(0, 1))}</span>
                <span><strong>${escapeHtml(review.author)}</strong><small>${escapeHtml([review.location, review.product_name].filter(Boolean).join(' · '))}</small></span>
              </footer>
            </article>`
            )
            .join('')}
        </div>
      </div>
    </section>`
    : '';

  const newsletter = renderNewsletter(site, { returnTo: '/', subscribed });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Senfluve',
    ...(site.url ? { url: site.url } : {}),
    email: site.contact_email,
    telephone: site.contact_phone,
    address: { '@type': 'PostalAddress', streetAddress: site.address, addressCountry: 'IN' },
    makesOffer: { '@type': 'Offer', itemOffered: { '@type': 'Product', name: 'Senfluve Eau de Parfum' } },
  };

  return pageShell({
    title: '',
    description:
      'Senfluve — considered eau de parfum in 20 ml and 50 ml, blended and bottled in Pune, India. Shop by mood and find your signature.',
    body: `${hero}${marquee}${moodsSection}${bestsellerSection}${discoverySection}${trustSection}${reviewsSection}${newsletter}`,
    page: 'home',
    active: '',
    site,
    cart,
    user,
    discovery,
    jsonLd,
    hideNewsletter: true,
    canonicalPath: '/',
  });
}

/* ───────────────────────────── SHOP ───────────────────────────── */

function shopPage({ site, cart, user, params }) {
  const discovery = getDiscoverySet();
  const mood = MOODS.includes(params.get('mood')) ? params.get('mood') : '';
  const forWhom = FOR_WHOM.includes(params.get('for')) ? params.get('for') : '';
  const sort = ['featured', 'price-asc', 'price-desc', 'name', 'newest'].includes(params.get('sort'))
    ? params.get('sort')
    : 'featured';
  const q = (params.get('q') || '').trim().slice(0, 80);
  const activeParams = { mood, for: forWhom, sort, q };
  const products = listProducts({ mood, forWhom, sort, q });
  const totalProducts = listProducts({ q }).length;
  const hasFilters = Boolean(mood || forWhom || q);

  const filterGroup = (title, key, values) => `
    <div class="filter-group">
      <h3 class="filter-group-title">${escapeHtml(title)}</h3>
      <div class="filter-options">
        ${values
          .map((value) => {
            const active = activeParams[key] === value;
            const href = shopUrl(activeParams, { [key]: active ? '' : value });
            return `<a class="filter-chip ${active ? 'is-active' : ''}" href="${href}" ${active ? 'aria-current="true"' : ''}>${escapeHtml(value)}${active ? ` ${icon('close', 12)}` : ''}</a>`;
          })
          .join('')}
      </div>
    </div>`;

  const activeChips = [];
  if (mood) activeChips.push({ label: `Mood: ${mood}`, href: shopUrl(activeParams, { mood: '' }) });
  if (forWhom) activeChips.push({ label: `For: ${forWhom}`, href: shopUrl(activeParams, { for: '' }) });
  if (q) activeChips.push({ label: `Search: “${q}”`, href: shopUrl(activeParams, { q: '' }) });

  const grid = products.length
    ? `<div class="product-grid shop-grid" data-shop-grid>${products.map(renderProductCard).join('')}</div>`
    : `
      <div class="empty-state shop-empty" data-shop-empty>
        <span class="empty-emblem">${icon('search', 28)}</span>
        <h2>No scents match those filters.</h2>
        <p>Try another mood or explore the full collection — your next signature may be one click away.</p>
        <a class="btn btn-primary" href="/shop">Clear all filters ${icon('arrow-right', 16)}</a>
      </div>`;

  const body = `
    <section class="page-banner page-banner-shop">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">The Collection</span>
          <h1 class="page-title">Find your <em>signature.</em></h1>
          <p>Ten eau de parfums, two sizes and a mood for every day. Filter by the way you want to feel, or browse the full collection at your own pace.</p>
        </div>
        <div class="page-banner-art" aria-hidden="true">
          <span class="page-banner-ring"></span>
          <img src="/media/mood/woody.svg" alt="" width="360" height="500">
          <span class="page-banner-caption">20 ml · 50 ml</span>
        </div>
      </div>
    </section>

    <section class="shop-section section-sm" aria-label="Shop products">
      <div class="page-shell shop-layout">
        <aside class="shop-filters" id="shop-filters" aria-label="Product filters">
          <div class="filter-head">
            <h2>Filters</h2>
            ${hasFilters ? `<a class="text-link" href="/shop">Clear all</a>` : ''}
          </div>
          ${filterGroup('Mood', 'mood', MOODS)}
          ${filterGroup('For whom', 'for', FOR_WHOM)}
          <div class="filter-note">
            ${icon('sparkle', 18)}
            <p><strong>Need help choosing?</strong> Start with the <a href="/#moods">mood cards</a> or try five scents with the Discovery Set.</p>
          </div>
        </aside>

        <div class="shop-main">
          <div class="shop-toolbar">
            <div class="shop-toolbar-left">
              <button class="btn btn-outline btn-small shop-filter-toggle" type="button" data-filter-toggle aria-controls="shop-filters" aria-expanded="false">
                ${icon('sliders', 16)} Filters ${hasFilters ? '<span class="filter-count-dot"></span>' : ''}
              </button>
              <p class="shop-count" aria-live="polite"><strong>${products.length}</strong> ${products.length === 1 ? 'fragrance' : 'fragrances'}${hasFilters ? ` of ${totalProducts}` : ''}</p>
            </div>
            <form class="sort-form" method="get" action="/shop" data-sort-form>
              ${mood ? `<input type="hidden" name="mood" value="${escapeHtml(mood)}">` : ''}
              ${forWhom ? `<input type="hidden" name="for" value="${escapeHtml(forWhom)}">` : ''}
              ${q ? `<input type="hidden" name="q" value="${escapeHtml(q)}">` : ''}
              <label for="sort-select">Sort by</label>
              <div class="select-wrap">
                <select id="sort-select" name="sort" data-sort-select>
                  <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Featured</option>
                  <option value="price-asc" ${sort === 'price-asc' ? 'selected' : ''}>Price: low to high</option>
                  <option value="price-desc" ${sort === 'price-desc' ? 'selected' : ''}>Price: high to low</option>
                  <option value="name" ${sort === 'name' ? 'selected' : ''}>Name: A–Z</option>
                  <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option>
                </select>
                ${icon('chevron-down', 15)}
              </div>
              <button class="btn btn-outline btn-small sort-apply" type="submit">Apply</button>
            </form>
          </div>

          ${
            activeChips.length
              ? `<div class="active-filters" aria-label="Active filters">
                  <span class="active-filters-label">Active</span>
                  ${activeChips.map((chip) => `<a class="active-filter" href="${chip.href}">${escapeHtml(chip.label)} ${icon('close', 12)}</a>`).join('')}
                </div>`
              : ''
          }

          ${grid}
        </div>
      </div>
    </section>`;

  return pageShell({
    title: hasFilters ? `Shop ${[mood, forWhom].filter(Boolean).join(' · ') || 'fragrances'}` : 'Shop all',
    description: 'Shop every Senfluve eau de parfum and the Discovery Set. Filter by mood and for whom, sort by price or name, and choose 20 ml or 50 ml.',
    body,
    page: 'shop',
    active: 'shop',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/shop',
  });
}

/* ───────────────────────────── PRODUCT ───────────────────────────── */

function productPage({ site, cart, user, product }) {
  const discovery = getDiscoverySet();
  const variants = product.variants || [];
  if (!variants.length) return notFoundPage({ site, cart, user });
  const defaultVariant = variants.find((v) => v.stock > 0) || variants[0];
  const images = product.images.length ? product.images : [product.cover_image];
  const related = getRelated(product, 4);
  const reviews = getPublishedReviews({ productId: product.id, limit: 3 });
  const allForProduct = getPublishedReviews({ productId: product.id });
  const avg = allForProduct.length ? allForProduct.reduce((s, r) => s + r.rating, 0) / allForProduct.length : 0;
  const isSet = product.type === 'set';
  const notes = [
    { label: 'Top notes', value: product.top_notes },
    { label: 'Heart notes', value: product.heart_notes },
    { label: 'Base notes', value: product.base_notes },
  ].filter((n) => n.value);
  const meta = [product.for_whom, product.mood].filter(Boolean).join(' · ');
  const freeShipping = site.free_shipping_threshold > 0;
  const shippingCopy = freeShipping
    ? `Complimentary shipping on orders of ${formatINR(site.free_shipping_threshold)} or more, otherwise a flat ${formatINR(site.shipping_fee)}. Dispatched from Pune within 1–2 business days.`
    : `Flat shipping of ${formatINR(site.shipping_fee)}. Dispatched from Pune within 1–2 business days.`;
  const howToWear =
    product.how_to_wear ||
    'Spray on pulse points — wrists, neck and behind the ears — from about 15 cm away. Let it settle naturally and avoid rubbing.';

  const sizeButtons = variants
    .map((variant) => {
      const active = variant.id === defaultVariant.id;
      const out = variant.stock <= 0;
      return `<button type="button" class="size-option ${active ? 'is-active' : ''}" data-product-size
        data-variant-id="${variant.id}" data-price="${variant.price}" data-stock="${variant.stock}" data-label="${escapeHtml(variant.label)}"
        aria-pressed="${active}" ${out ? 'disabled' : ''}>
        <span>${escapeHtml(variant.label)}</span><small>${formatINR(variant.price)}${out ? ' · Sold out' : ''}</small>
      </button>`;
    })
    .join('');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.tagline,
    brand: { '@type': 'Brand', name: 'Senfluve' },
    category: isSet ? 'Fragrance Discovery Set' : 'Eau de Parfum',
    offers: variants.map((variant) => ({
      '@type': 'Offer',
      name: `${product.name} — ${variant.label}`,
      price: variant.price,
      priceCurrency: 'INR',
      availability: variant.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${site.url || ''}/product/${product.slug}`,
      itemCondition: 'https://schema.org/NewCondition',
    })),
    ...(allForProduct.length
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(avg.toFixed(1)),
            reviewCount: allForProduct.length,
          },
        }
      : {}),
  };

  const body = `
    <div class="product-page page-shell" data-product-page data-product-name="${escapeHtml(product.name)}">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span aria-hidden="true">/</span>
        <a href="/shop">Shop</a><span aria-hidden="true">/</span>
        ${!isSet && product.mood ? `<a href="/shop?mood=${encodeURIComponent(product.mood)}">${escapeHtml(product.mood)}</a><span aria-hidden="true">/</span>` : ''}
        <span aria-current="page">${escapeHtml(product.name)}</span>
      </nav>

      <div class="product-layout">
        <div class="product-gallery reveal" data-gallery>
          <div class="product-gallery-main">
            <img src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)} — demo product image 1" width="800" height="1000" fetchpriority="high" data-gallery-main>
            ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
            ${images.length > 1 ? `<span class="gallery-counter"><span data-gallery-index>1</span> / ${images.length}</span>` : ''}
          </div>
          ${
            images.length > 1
              ? `<div class="product-thumbs" role="group" aria-label="Product images">
                  ${images
                    .map(
                      (src, index) => `
                    <button type="button" class="product-thumb ${index === 0 ? 'is-active' : ''}" data-gallery-thumb data-src="${escapeHtml(src)}" data-index="${index}" aria-label="View image ${index + 1} of ${images.length}" aria-pressed="${index === 0}">
                      <img src="${escapeHtml(src)}" alt="" width="800" height="1000" loading="lazy" decoding="async">
                    </button>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="product-info reveal" style="--delay:90ms">
          <div class="product-labels">
            <span class="eyebrow">${escapeHtml(meta || 'The Discovery Set')}</span>
            ${product.badge ? `<span class="product-label-badge">${escapeHtml(product.badge)}</span>` : ''}
          </div>
          <h1 class="product-title">${escapeHtml(product.name)}</h1>
          <p class="product-tagline">${escapeHtml(product.tagline)}</p>
          ${
            allForProduct.length
              ? `<a class="product-rating" href="#product-reviews">${stars(avg)} <span>${avg.toFixed(1)} · ${pluralize(allForProduct.length, 'review')}</span></a>`
              : ''
          }

          <div class="product-price-row">
            <span class="product-price" data-product-price>${formatINR(defaultVariant.price)}</span>
            <span class="product-tax">MRP inclusive of all taxes</span>
          </div>
          <p class="product-stock ${defaultVariant.stock <= 0 ? 'is-out' : defaultVariant.stock <= 8 ? 'is-low' : ''}" data-product-stock>
            ${
              defaultVariant.stock <= 0
                ? 'Sold out in this size'
                : defaultVariant.stock <= 8
                  ? `Only ${defaultVariant.stock} left in ${escapeHtml(defaultVariant.label)}`
                  : `In stock · ${escapeHtml(defaultVariant.label)}`
            }
          </p>

          <form class="product-form" method="post" action="/cart/add" data-add-form data-product-form>
            <input type="hidden" name="variant_id" value="${defaultVariant.id}" data-variant-input>
            <div class="form-group">
              <div class="form-label-row"><span class="form-label">Size</span><span class="form-hint">${escapeHtml(defaultVariant.label)}</span></div>
              <div class="size-options" role="group" aria-label="Choose a size">${sizeButtons}</div>
            </div>
            <div class="form-group">
              <span class="form-label">Quantity</span>
              <div class="qty-stepper" role="group" aria-label="Quantity">
                <button type="button" class="qty-btn" data-qty-minus aria-label="Decrease quantity">${icon('minus', 16)}</button>
                <input type="number" name="quantity" value="1" min="1" max="${Math.max(1, Math.min(10, defaultVariant.stock || 1))}" step="1" inputmode="numeric" aria-label="Quantity" data-qty-input>
                <button type="button" class="qty-btn" data-qty-plus aria-label="Increase quantity">${icon('plus', 16)}</button>
              </div>
            </div>
            <div class="product-form-actions">
              <button type="submit" class="btn btn-primary btn-large" data-main-add ${defaultVariant.stock <= 0 ? 'disabled' : ''}>${defaultVariant.stock <= 0 ? 'Sold out' : 'Add to bag'}</button>
              <button type="submit" name="buy_now" value="1" class="btn btn-gold btn-large" data-buy-now ${defaultVariant.stock <= 0 ? 'disabled' : ''}>Buy it now</button>
            </div>
            <p class="form-status" data-product-status role="status" aria-live="polite"></p>
          </form>

          <ul class="product-assurances">
            <li>${icon('truck', 18)}<span>${freeShipping ? `Free shipping over ${formatINR(site.free_shipping_threshold)}` : 'Fast dispatch from Pune'}</span></li>
            <li>${icon('shield', 18)}<span>Secure checkout · COD &amp; UPI</span></li>
            <li>${icon('pin', 18)}<span>Blended and bottled in Pune</span></li>
          </ul>

          ${
            notes.length
              ? `<div class="product-notes-quick">
                  ${notes.map((n) => `<div><span>${escapeHtml(n.label.replace(' notes', ''))}</span><strong>${escapeHtml(n.value)}</strong></div>`).join('')}
                </div>`
              : ''
          }
        </div>
      </div>
    </div>

    <section class="product-story section" aria-labelledby="product-story-title">
      <div class="page-shell product-story-grid">
        <div class="product-story-copy reveal">
          <span class="eyebrow">${isSet ? 'How it works' : 'The composition'}</span>
          <h2 class="section-title" id="product-story-title">${isSet ? 'A little of each,' : 'Notes that unfold'} <em>${isSet ? 'in your own time.' : 'slowly.'}</em></h2>
          <p class="product-story-lead">${escapeHtml(product.description || product.tagline)}</p>
          ${product.longevity ? `<div class="longevity-card"><span class="longevity-icon">${icon('clock', 22)}</span><div><small>Longevity</small><strong>${escapeHtml(product.longevity)}</strong><span>on skin, as experienced by our team</span></div></div>` : ''}
        </div>
        <div class="product-story-notes reveal" style="--delay:80ms">
          ${
            notes.length
              ? notes
                  .map(
                    (note, index) => `
                <div class="note-row">
                  <span class="note-index">0${index + 1}</span>
                  <div><h3>${escapeHtml(note.label)}</h3><p>${escapeHtml(note.value)}</p></div>
                </div>`
                  )
                  .join('')
              : `<div class="note-row"><span class="note-index">01</span><div><h3>Five scents, one set</h3><p>${escapeHtml(product.tagline)}</p></div></div>
                 <div class="note-row"><span class="note-index">02</span><div><h3>Wear before you choose</h3><p>Each 2 ml vial gives you several wears, so you can decide over days, not minutes.</p></div></div>
                 <div class="note-row"><span class="note-index">03</span><div><h3>Then find your full size</h3><p>Every scent in the set is available in 20 ml and 50 ml.</p></div></div>`
          }
        </div>
      </div>
    </section>

    <section class="product-details-section" aria-labelledby="product-details-title">
      <div class="page-shell product-details-grid">
        <div class="product-details-copy reveal">
          <span class="eyebrow">Good to know</span>
          <h2 class="section-title" id="product-details-title">How to wear, <em>keep &amp; care.</em></h2>
          <p>Everything you need to enjoy your fragrance — and what to expect after you order.</p>
        </div>
        <div class="accordion reveal" style="--delay:80ms">
          <details class="accordion-item" open>
            <summary><span>How to wear</span><span class="accordion-icon">${icon('plus', 18)}</span></summary>
            <div class="accordion-panel"><p>${escapeHtml(howToWear)}</p></div>
          </details>
          <details class="accordion-item">
            <summary><span>Shipping &amp; returns</span><span class="accordion-icon">${icon('plus', 18)}</span></summary>
            <div class="accordion-panel">
              <p>${escapeHtml(shippingCopy)}</p>
              <p>Unopened, sealed products can be returned within 7 days of delivery. Damaged or incorrect items are replaced or refunded — see our <a href="/policies/shipping">Shipping Policy</a> and <a href="/policies/refund">Refund Policy</a>.</p>
            </div>
          </details>
          <details class="accordion-item">
            <summary><span>Safety &amp; storage</span><span class="accordion-icon">${icon('plus', 18)}</span></summary>
            <div class="accordion-panel">
              <p>For external use only. Keep away from children and pets. Do not apply to broken or irritated skin, and avoid contact with eyes. Discontinue use if irritation occurs. Store upright in a cool, dry place away from direct sunlight and heat.</p>
            </div>
          </details>
          ${isSet ? '' : `<details class="accordion-item"><summary><span>Ingredients &amp; approach</span><span class="accordion-icon">${icon('plus', 18)}</span></summary><div class="accordion-panel"><p>Senfluve eau de parfum is a blend of fragrance oils, alcohol and water. This is a demonstration storefront, so a full INCI ingredient list and allergen declaration will be added to the pack and this page before launch.</p></div></details>`}
        </div>
      </div>
    </section>

    ${
      reviews.length
        ? `<section class="product-reviews section-sm" id="product-reviews" aria-labelledby="product-reviews-title">
            <div class="page-shell">
              <div class="reviews-head reveal">
                <div><span class="eyebrow">Customer notes</span><h2 class="section-title" id="product-reviews-title">What they’re <em>saying.</em></h2></div>
                <div class="reviews-summary"><div class="reviews-score">${avg.toFixed(1)}</div><div>${stars(avg)}<p>${pluralize(allForProduct.length, 'review')} for ${escapeHtml(product.name)}</p></div></div>
              </div>
              <div class="review-grid review-grid-compact">
                ${reviews
                  .map(
                    (review, index) => `
                  <article class="review-card reveal" style="--delay:${index * 70}ms">
                    <div class="review-card-top">${stars(review.rating)}<span class="review-quote-mark" aria-hidden="true">“</span></div>
                    <h3>${escapeHtml(review.title)}</h3>
                    <p class="review-body">${escapeHtml(review.body)}</p>
                    <footer class="review-footer"><span class="review-avatar" aria-hidden="true">${escapeHtml(review.author.slice(0, 1))}</span><span><strong>${escapeHtml(review.author)}</strong><small>${escapeHtml(review.location || 'India')}</small></span></footer>
                  </article>`
                  )
                  .join('')}
              </div>
            </div>
          </section>`
        : ''
    }

    ${
      related.length
        ? `<section class="related-section section" aria-labelledby="related-title">
            <div class="page-shell">
              ${sectionHeading({
                eyebrow: 'Complete the collection',
                title: 'You may also',
                accent: 'love.',
                copy: isSet ? 'Once you’ve found your favourite, full sizes are waiting.' : 'Kindred scents chosen by mood and character.',
                link: { href: '/shop', label: 'Shop all fragrances' },
                id: 'related-title',
              })}
              <div class="product-grid product-grid-4">${related.map(renderProductCard).join('')}</div>
            </div>
          </section>`
        : ''
    }

    <div class="sticky-atc" data-sticky-atc hidden>
      <div class="sticky-atc-inner">
        <img src="${escapeHtml(product.cover_image)}" alt="" width="44" height="55">
        <div class="sticky-atc-info"><strong>${escapeHtml(product.name)}</strong><span data-sticky-meta>${escapeHtml(defaultVariant.label)} · ${formatINR(defaultVariant.price)}</span></div>
        <button type="button" class="btn btn-primary btn-small" data-sticky-add ${defaultVariant.stock <= 0 ? 'disabled' : ''}>Add to bag</button>
      </div>
    </div>`;

  return pageShell({
    title: product.name,
    description: truncate(product.tagline || product.description || 'Senfluve eau de parfum', 155),
    body,
    page: 'product',
    active: 'shop',
    site,
    cart,
    user,
    discovery,
    jsonLd,
    canonicalPath: `/product/${product.slug}`,
    bodyClass: 'product-body',
  });
}

/* ───────────────────────────── CART ───────────────────────────── */

function cartPage({ site, cart, user }) {
  const discovery = getDiscoverySet();
  const items = cart.items || [];
  const body = items.length
    ? `
    <section class="page-banner page-banner-compact">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">Your selection</span>
          <h1 class="page-title">Your <em>bag.</em></h1>
          <p>${pluralize(cart.count, 'item')} reserved for the next 30 minutes of browsing — tax included, shipping calculated below.</p>
        </div>
      </div>
    </section>
    <section class="cart-page section-sm" data-cart-page>
      <div class="page-shell cart-layout">
        <div class="cart-page-main">
          <div class="cart-page-head"><span>Product</span><span>Quantity</span><span>Total</span></div>
          <ul class="cart-page-lines">
            ${items
              .map((item) => {
                const nextQty = Math.min(Math.min(10, item.stock), item.quantity + 1);
                const canInc = nextQty > item.quantity;
                return `
                <li class="cart-page-line">
                  <div class="cart-page-product">
                    <a class="cart-page-media" href="/product/${escapeHtml(item.slug)}">
                      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" width="140" height="175" loading="lazy">
                    </a>
                    <div class="cart-page-info">
                      <span class="eyebrow">${escapeHtml(item.product_type === 'set' ? 'Discovery set' : 'Eau de parfum')}</span>
                      <h2><a href="/product/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a></h2>
                      <p>${escapeHtml(item.variant_label)} · ${formatINR(item.unit_price)} each</p>
                      <form method="post" action="/cart/remove" data-cart-form class="cart-remove-form">
                        <input type="hidden" name="variant_id" value="${item.variant_id}">
                        <button type="submit" class="text-link cart-remove-btn">${icon('trash', 14)} Remove</button>
                      </form>
                    </div>
                  </div>
                  <div class="cart-page-qty">
                    <div class="qty-stepper" role="group" aria-label="Quantity for ${escapeHtml(item.name)}">
                      <form method="post" action="/cart/update" data-cart-form>
                        <input type="hidden" name="variant_id" value="${item.variant_id}">
                        <input type="hidden" name="quantity" value="${Math.max(1, item.quantity - 1)}">
                        <button type="submit" class="qty-btn" aria-label="Decrease quantity of ${escapeHtml(item.name)}" ${item.quantity <= 1 ? 'disabled' : ''}>${icon('minus', 15)}</button>
                      </form>
                      <span class="qty-value">${item.quantity}</span>
                      <form method="post" action="/cart/update" data-cart-form>
                        <input type="hidden" name="variant_id" value="${item.variant_id}">
                        <input type="hidden" name="quantity" value="${nextQty}">
                        <button type="submit" class="qty-btn" aria-label="Increase quantity of ${escapeHtml(item.name)}" ${canInc ? '' : 'disabled'}>${icon('plus', 15)}</button>
                      </form>
                    </div>
                    ${item.quantity >= item.stock ? `<small class="stock-note">Only ${item.stock} available</small>` : ''}
                  </div>
                  <div class="cart-page-line-total">${formatINR(item.line_total)}</div>
                </li>`;
              })
              .join('')}
          </ul>
          <div class="cart-continue"><a class="text-link text-link-arrow" href="/shop">${icon('arrow-left', 15)} Continue shopping</a></div>
        </div>

        <aside class="order-summary" aria-labelledby="summary-title">
          <span class="eyebrow">Order summary</span>
          <h2 id="summary-title">The details</h2>
          <dl class="summary-rows">
            <div><dt>Subtotal (${pluralize(cart.count, 'item')})</dt><dd>${formatINR(cart.subtotal)}</dd></div>
            <div><dt>Shipping</dt><dd>${cart.shipping === 0 ? '<span class="free-ship">Complimentary</span>' : formatINR(cart.shipping)}</dd></div>
            <div class="summary-total"><dt>Total</dt><dd>${formatINR(cart.total)}</dd></div>
          </dl>
          <p class="summary-tax">MRP inclusive of all taxes.</p>
          ${
            !cart.qualifies_free_shipping && cart.free_shipping_threshold > 0
              ? `<div class="summary-ship-note">${icon('truck', 17)} Add <strong>${formatINR(cart.free_shipping_remaining)}</strong> more to unlock free shipping.<div class="shipping-bar"><span style="width:${Math.min(100, Math.round((cart.subtotal / cart.free_shipping_threshold) * 100))}%"></span></div></div>`
              : `<div class="summary-ship-note summary-ship-note-ok">${icon('check', 17)} Your order qualifies for complimentary shipping.</div>`
          }
          <a class="btn btn-primary btn-block btn-large" href="/checkout">Continue to checkout ${icon('arrow-right', 17)}</a>
          <div class="summary-payments"><span>${icon('lock', 15)} Demo checkout</span><span>COD</span><span>UPI</span></div>
          <ul class="summary-assurances">
            <li>${icon('shield', 16)} <span>No real payment is collected in this demo.</span></li>
            <li>${icon('package', 16)} <span>Dispatched from Pune within 1–2 business days.</span></li>
            <li>${icon('heart', 16)} <span>7-day returns on unopened, sealed products.</span></li>
          </ul>
        </aside>
      </div>
    </section>`
    : `
    <section class="page-banner page-banner-compact">
      <div class="page-shell page-banner-inner"><div class="page-banner-copy"><span class="eyebrow">Your selection</span><h1 class="page-title">Your <em>bag.</em></h1></div></div>
    </section>
    <section class="section-sm"><div class="page-shell"><div class="empty-state empty-state-large">
      <span class="empty-emblem">${icon('bag', 32)}</span>
      <h2>Your bag is empty — for now.</h2>
      <p>Begin with a bestseller, follow a mood, or try five scents with the Discovery Set.</p>
      <div class="empty-actions"><a class="btn btn-primary" href="/shop">Explore the collection ${icon('arrow-right', 16)}</a><a class="btn btn-outline" href="/shop?mood=Fresh">Shop by mood</a></div>
    </div></div></section>`;

  return pageShell({
    title: 'Your bag',
    description: 'Review your Senfluve bag and continue to checkout.',
    body,
    page: 'cart',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/cart',
    noindex: true,
  });
}

/* ───────────────────────────── ABOUT ───────────────────────────── */

function aboutPage({ site, cart, user }) {
  const discovery = getDiscoverySet();
  const story = site.founder_story;
  const storyParts = story.split(/\n+/).filter(Boolean);
  const body = `
    <section class="about-hero">
      <div class="page-shell about-hero-grid">
        <div class="about-hero-copy reveal">
          <span class="eyebrow">Our story</span>
          <h1 class="page-title">A house of scent, <em>born in Pune.</em></h1>
          <p class="about-hero-lead">${escapeHtml(site.about_intro)}</p>
          <div class="about-hero-actions">
            <a class="btn btn-primary" href="/shop">Shop the collection ${icon('arrow-right', 17)}</a>
            <a class="text-link text-link-arrow" href="#values">What we believe ${icon('arrow-up-right', 15)}</a>
          </div>
          <dl class="about-facts">
            <div><dt>10</dt><dd>Eau de parfums</dd></div>
            <div><dt>2</dt><dd>Considered sizes</dd></div>
            <div><dt>1</dt><dd>Home: Pune, India</dd></div>
          </dl>
        </div>
        <figure class="about-hero-media reveal" style="--delay:100ms">
          <img src="/assets/images/about-hero.jpg" alt="A perfumer blending fragrance oils by hand in a studio — demo photograph" width="1800" height="1200" fetchpriority="high">
          <figcaption><span>${icon('pin', 15)} Pune, India</span><span>Blended with care, in small batches</span></figcaption>
        </figure>
      </div>
    </section>

    <section class="section about-story" aria-labelledby="about-story-title">
      <div class="page-shell about-story-grid">
        <figure class="about-story-media reveal">
          <img src="/assets/images/about-studio.jpg" alt="Amber glass bottles, scent strips and raw ingredients on a studio table — demo photograph" width="1800" height="1200" loading="lazy">
          <figcaption>Inside the studio · raw materials, blotters and a little patience</figcaption>
        </figure>
        <div class="about-story-copy reveal" style="--delay:80ms">
          <span class="eyebrow">Why Senfluve</span>
          <h2 class="section-title" id="about-story-title">A slower kind of <em>luxury.</em></h2>
          ${storyParts.map((part) => `<p class="about-story-text">${escapeHtml(part)}</p>`).join('') || `<p class="about-story-text">${escapeHtml(story)}</p>`}
          <blockquote class="about-quote">“A fine fragrance should feel personal, never precious.”</blockquote>
          <p class="about-signature">— The Senfluve team, Pune</p>
        </div>
      </div>
    </section>

    <section class="section about-ritual" id="ritual" aria-labelledby="ritual-title">
      <div class="page-shell">
        ${sectionHeading({
          eyebrow: 'Finding your scent',
          title: 'Three steps to',
          accent: 'your signature.',
          copy: 'A simple, unhurried way to choose a fragrance you’ll actually wear — no guesswork required.',
          id: 'ritual-title',
        })}
        <ol class="steps-grid">
          <li class="step-card reveal">
            <span class="step-number">01</span>
            <span class="step-icon">${icon('sparkle', 24)}</span>
            <h3>Start with a mood</h3>
            <p>Ask yourself how you want to feel: fresh and clear, grounded and woody, softly floral, or warm and golden. Begin there.</p>
          </li>
          <li class="step-card reveal" style="--delay:80ms">
            <span class="step-number">02</span>
            <span class="step-icon">${icon('feather', 24)}</span>
            <h3>Read the notes</h3>
            <p>Top notes are the first impression; heart and base notes are what linger. Look for ingredients you already love — then try one that surprises you.</p>
          </li>
          <li class="step-card reveal" style="--delay:160ms">
            <span class="step-number">03</span>
            <span class="step-icon">${icon('droplet', 24)}</span>
            <h3>Choose your size</h3>
            <p>Begin with a 20 ml to carry and try, or commit to the 50 ml. Still deciding between scents? The Discovery Set lets you live with five first.</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="section about-values" id="values" aria-labelledby="values-title">
      <div class="page-shell">
        ${sectionHeading({
          eyebrow: 'What we believe',
          title: 'Considered in every',
          accent: 'detail.',
          copy: 'No noise, no unnecessary complications. Just a clear point of view, carried through from the first note to the final box.',
          id: 'values-title',
        })}
        <div class="values-grid">
          <article class="value-card reveal">
            <span class="value-icon">${icon('leaf', 24)}</span>
            <h3>Composed with intention</h3>
            <p>Every scent is built around a clear idea — not a long list of notes. We edit until only what matters remains.</p>
          </article>
          <article class="value-card reveal" style="--delay:70ms">
            <span class="value-icon">${icon('pin', 24)}</span>
            <h3>Made in Pune</h3>
            <p>Senfluve is imagined, blended and bottled in Pune, India — close to the people and the city that shaped it.</p>
          </article>
          <article class="value-card reveal" style="--delay:140ms">
            <span class="value-icon">${icon('users', 24)}</span>
            <h3>For everyone</h3>
            <p>We label scents for men, women and unisex, but we’d rather you simply choose what you love. Fragrance has no dress code.</p>
          </article>
          <article class="value-card reveal" style="--delay:210ms">
            <span class="value-icon">${icon('gift', 24)}</span>
            <h3>Everyday, elevated</h3>
            <p>Luxury should fit into real life. Two sizes, thoughtful packaging and scents that feel like you — on ordinary days too.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="about-cta" aria-labelledby="about-cta-title">
      <div class="page-shell about-cta-inner reveal">
        <span class="eyebrow eyebrow-gold">Your turn</span>
        <h2 id="about-cta-title">Find the one that feels like <em>you.</em></h2>
        <p>Ten scents, two sizes, and a Discovery Set if you’d like to take your time.</p>
        <div class="about-cta-actions">
          <a class="btn btn-gold" href="/shop">Shop all fragrances ${icon('arrow-right', 17)}</a>
          ${discovery ? `<a class="btn btn-outline-light" href="/product/${escapeHtml(discovery.slug)}">Explore the Discovery Set</a>` : ''}
        </div>
      </div>
    </section>`;

  return pageShell({
    title: 'About',
    description: 'The Senfluve story: considered eau de parfum, blended and bottled in Pune, India. Read our founder story and discover three simple steps to finding your signature scent.',
    body,
    page: 'about',
    active: 'about',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/about',
  });
}

/* ───────────────────────────── CONTACT ───────────────────────────── */

function contactPage({ site, cart, user, values = {}, errors = {}, sent = false }) {
  const discovery = getDiscoverySet();
  const val = (key) => escapeHtml(values[key] || '');
  const err = (key) => (errors[key] ? `<p class="field-error" id="err-${key}">${escapeHtml(errors[key])}</p>` : '');
  const invalid = (key) => (errors[key] ? `aria-invalid="true" aria-describedby="err-${key}"` : '');
  const body = `
    <section class="page-banner page-banner-compact page-banner-contact">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">We’d love to hear from you</span>
          <h1 class="page-title">Let’s talk <em>scent.</em></h1>
          <p>Questions about a fragrance, your order or a return? Send us a note and our Pune-based team will help you find the way forward.</p>
        </div>
      </div>
    </section>

    <section class="section-sm contact-section" aria-label="Contact Senfluve">
      <div class="page-shell contact-layout">
        <div class="contact-form-card reveal" id="contact-form">
          <span class="eyebrow">Send a message</span>
          <h2 class="contact-form-title">How can we help?</h2>
          ${
            sent
              ? `<div class="form-alert form-alert-success" role="status">${icon('check', 19)}<div><strong>Thank you — your message is with us.</strong><span>We’ve saved your note and will reply by email. For order questions, include your order number if you have one.</span></div></div>`
              : ''
          }
          ${
            Object.keys(errors).length
              ? `<div class="form-alert form-alert-error" role="alert">${icon('close', 18)}<div><strong>Please check the highlighted fields.</strong><span>Your message has not been sent yet.</span></div></div>`
              : ''
          }
          <form class="contact-form" method="post" action="/contact" data-contact-form novalidate>
            <div class="form-row">
              <div class="field">
                <label for="contact-name">Full name <span aria-hidden="true">*</span></label>
                <input id="contact-name" name="name" type="text" autocomplete="name" required maxlength="100" value="${val('name')}" ${invalid('name')} placeholder="Your full name">
                ${err('name')}
              </div>
              <div class="field">
                <label for="contact-email">Email address <span aria-hidden="true">*</span></label>
                <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="150" value="${val('email')}" ${invalid('email')} placeholder="you@example.com">
                ${err('email')}
              </div>
            </div>
            <div class="form-row">
              <div class="field">
                <label for="contact-phone">Phone number <small>(optional)</small></label>
                <input id="contact-phone" name="phone" type="tel" autocomplete="tel" maxlength="20" value="${val('phone')}" ${invalid('phone')} placeholder="+91 98765 43210">
                ${err('phone')}
              </div>
              <div class="field">
                <label for="contact-order">Order number <small>(optional)</small></label>
                <input id="contact-order" name="order_number" type="text" maxlength="30" value="${val('order_number')}" placeholder="e.g. SF-1001">
              </div>
            </div>
            <div class="field">
              <label for="contact-message">Your message <span aria-hidden="true">*</span></label>
              <textarea id="contact-message" name="message" rows="5" required maxlength="2000" ${invalid('message')} placeholder="Tell us what you’re looking for, or how we can help with your order.">${val('message')}</textarea>
              ${err('message')}
            </div>
            <div class="contact-form-foot">
              <button type="submit" class="btn btn-primary btn-large">Send message ${icon('arrow-right', 17)}</button>
              <p class="contact-form-note">${icon('lock', 14)} Your details are used only to respond to this enquiry.</p>
            </div>
            <p class="form-status" data-contact-status role="status" aria-live="polite"></p>
          </form>
        </div>

        <aside class="contact-side reveal" style="--delay:90ms">
          <div class="contact-card">
            <span class="eyebrow">Reach us directly</span>
            <h2>We’re here, in Pune.</h2>
            <ul class="contact-list">
              <li><span class="contact-li-icon">${icon('mail', 18)}</span><div><small>Email</small><a href="mailto:${escapeHtml(site.contact_email)}">${escapeHtml(site.contact_email)}</a></div></li>
              <li><span class="contact-li-icon">${icon('phone', 18)}</span><div><small>Phone</small><a href="tel:${escapeHtml(String(site.contact_phone).replace(/[^\d+]/g, ''))}">${escapeHtml(site.contact_phone)}</a></div></li>
              <li><span class="contact-li-icon">${icon('pin', 18)}</span><div><small>Studio &amp; registered address</small><address>${escapeHtml(site.address)}</address></div></li>
            </ul>
          </div>
          <div class="contact-card contact-card-grievance">
            <span class="eyebrow eyebrow-gold">Consumer grievances</span>
            <h2>Grievance Officer</h2>
            <p class="grievance-name">${escapeHtml(site.grievance_name)}</p>
            <ul class="contact-list contact-list-compact">
              <li><span class="contact-li-icon">${icon('mail', 17)}</span><div><small>Email</small><a href="mailto:${escapeHtml(site.grievance_email)}">${escapeHtml(site.grievance_email)}</a></div></li>
              <li><span class="contact-li-icon">${icon('phone', 17)}</span><div><small>Phone</small><a href="tel:${escapeHtml(String(site.grievance_phone).replace(/[^\d+]/g, ''))}">${escapeHtml(site.grievance_phone)}</a></div></li>
            </ul>
            <p class="grievance-note">For complaints or escalations relating to an order, please include your order number so we can look into it promptly.</p>
          </div>
          <div class="contact-help-links">
            <a href="/account#track">${icon('package', 18)}<span><strong>Track an order</strong><small>Use your order number and email</small></span>${icon('arrow-up-right', 16)}</a>
            <a href="/policies/refund">${icon('heart', 18)}<span><strong>Returns &amp; refunds</strong><small>Read the 7-day return policy</small></span>${icon('arrow-up-right', 16)}</a>
          </div>
        </aside>
      </div>
    </section>`;

  return pageShell({
    title: 'Contact',
    description: 'Contact Senfluve in Pune — email, phone, studio address and Grievance Officer details, or send us a message using the contact form.',
    body,
    page: 'contact',
    active: 'contact',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/contact',
  });
}

/* ───────────────────────────── CHECKOUT ───────────────────────────── */

function checkoutPage({ site, cart, user, values = {}, errors = {} }) {
  const v = (key, fallback = '') => escapeHtml(values[key] != null && values[key] !== '' ? values[key] : fallback);
  const err = (key) => (errors[key] ? `<p class="field-error" id="co-err-${key}">${escapeHtml(errors[key])}</p>` : '');
  const invalid = (key) => (errors[key] ? `aria-invalid="true" aria-describedby="co-err-${key}"` : '');
  const state = values.state || 'Maharashtra';
  const payment = values.payment_method === 'upi' ? 'upi' : 'cod';
  const errorKeys = Object.keys(errors);

  const body = `
    <div class="checkout-page" data-checkout-page>
      <div class="page-shell checkout-wrap">
        <header class="checkout-head">
          <span class="eyebrow">Checkout</span>
          <h1 class="checkout-title">Almost <em>yours.</em></h1>
        </header>
        <div class="checkout-main">
          <div class="checkout-topline">
            <a class="text-link text-link-arrow" href="/cart">${icon('arrow-left', 15)} Back to bag</a>
            <span class="checkout-secure">${icon('lock', 14)} Secure demo checkout</span>
          </div>
          <div class="checkout-demo-note">${icon('sparkle', 17)} <p><strong>This is a demo checkout.</strong> No real payment is collected. Placing an order saves it to the store’s admin panel so you can test order management end to end.</p></div>

          ${
            errorKeys.length
              ? `<div class="form-alert form-alert-error" role="alert">${icon('close', 18)}<div><strong>Please check the highlighted fields.</strong><span>Your order has not been placed yet.</span></div></div>`
              : ''
          }

          <form class="checkout-form" method="post" action="/checkout" id="checkout-form" novalidate>
            <section class="checkout-card">
              <div class="checkout-card-head"><span class="checkout-step">01</span><div><h2>Contact</h2><p>We’ll use these details for order updates.</p></div></div>
              <div class="form-row">
                <div class="field">
                  <label for="co-email">Email address <span aria-hidden="true">*</span></label>
                  <input id="co-email" name="email" type="email" autocomplete="email" required value="${v('email', user?.email || '')}" ${invalid('email')} placeholder="you@example.com">
                  ${err('email')}
                </div>
                <div class="field">
                  <label for="co-phone">Phone number <span aria-hidden="true">*</span></label>
                  <input id="co-phone" name="phone" type="tel" autocomplete="tel" required inputmode="tel" value="${v('phone', user?.phone || '')}" ${invalid('phone')} placeholder="10-digit mobile number">
                  ${err('phone')}
                </div>
              </div>
            </section>

            <section class="checkout-card">
              <div class="checkout-card-head"><span class="checkout-step">02</span><div><h2>Shipping address</h2><p>We currently deliver within India.</p></div></div>
              <div class="form-row">
                <div class="field">
                  <label for="co-first">First name <span aria-hidden="true">*</span></label>
                  <input id="co-first" name="first_name" type="text" autocomplete="given-name" required maxlength="60" value="${v('first_name')}" ${invalid('first_name')} placeholder="First name">
                  ${err('first_name')}
                </div>
                <div class="field">
                  <label for="co-last">Last name <span aria-hidden="true">*</span></label>
                  <input id="co-last" name="last_name" type="text" autocomplete="family-name" required maxlength="60" value="${v('last_name')}" ${invalid('last_name')} placeholder="Last name">
                  ${err('last_name')}
                </div>
              </div>
              <div class="field">
                <label for="co-address1">Flat, house no., building, street <span aria-hidden="true">*</span></label>
                <input id="co-address1" name="address1" type="text" autocomplete="address-line1" required maxlength="180" value="${v('address1')}" ${invalid('address1')} placeholder="House number and street">
                ${err('address1')}
              </div>
              <div class="field">
                <label for="co-address2">Area, landmark <small>(optional)</small></label>
                <input id="co-address2" name="address2" type="text" autocomplete="address-line2" maxlength="180" value="${v('address2')}" placeholder="Apartment, suite, landmark">
              </div>
              <div class="form-row form-row-3">
                <div class="field">
                  <label for="co-city">City <span aria-hidden="true">*</span></label>
                  <input id="co-city" name="city" type="text" autocomplete="address-level2" required maxlength="80" value="${v('city')}" ${invalid('city')} placeholder="City">
                  ${err('city')}
                </div>
                <div class="field">
                  <label for="co-state">State <span aria-hidden="true">*</span></label>
                  <div class="select-wrap">
                    <select id="co-state" name="state" autocomplete="address-level1" required ${invalid('state')}>
                      ${INDIAN_STATES.map((s) => `<option value="${escapeHtml(s)}" ${state === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                    </select>
                    ${icon('chevron-down', 15)}
                  </div>
                  ${err('state')}
                </div>
                <div class="field">
                  <label for="co-pincode">PIN code <span aria-hidden="true">*</span></label>
                  <input id="co-pincode" name="pincode" type="text" inputmode="numeric" autocomplete="postal-code" required maxlength="6" pattern="[1-9][0-9]{5}" value="${v('pincode')}" ${invalid('pincode')} placeholder="6-digit PIN">
                  ${err('pincode')}
                </div>
              </div>
              <div class="field">
                <label for="co-notes">Order notes <small>(optional)</small></label>
                <textarea id="co-notes" name="notes" rows="3" maxlength="800" placeholder="Anything we should know about delivery?">${v('notes')}</textarea>
              </div>
            </section>

            <section class="checkout-card">
              <div class="checkout-card-head"><span class="checkout-step">03</span><div><h2>Payment</h2><p>All transactions are demo transactions. No money is collected.</p></div></div>
              <div class="payment-options" role="radiogroup" aria-label="Payment method">
                <label class="payment-option ${payment === 'cod' ? 'is-selected' : ''}">
                  <input type="radio" name="payment_method" value="cod" ${payment === 'cod' ? 'checked' : ''}>
                  <span class="payment-option-radio" aria-hidden="true"></span>
                  <span class="payment-option-icon">${icon('truck', 22)}</span>
                  <span class="payment-option-copy"><strong>Cash on Delivery</strong><small>Pay in cash when your order arrives. Available across India.</small></span>
                  <span class="payment-option-tag">Popular</span>
                </label>
                <label class="payment-option ${payment === 'upi' ? 'is-selected' : ''}">
                  <input type="radio" name="payment_method" value="upi" ${payment === 'upi' ? 'checked' : ''}>
                  <span class="payment-option-radio" aria-hidden="true"></span>
                  <span class="payment-option-icon">${icon('phone', 22)}</span>
                  <span class="payment-option-copy"><strong>UPI <em>· demo</em></strong><small>Choose UPI and we’ll mark the order as awaiting payment. No real UPI request is raised in this demo.</small></span>
                </label>
              </div>
              <p class="checkout-payment-note">${icon('shield', 15)} Payment status can be updated by the store team from the admin panel once an order is confirmed.</p>
            </section>

            <button type="submit" class="btn btn-primary btn-block btn-large checkout-submit">Place order · ${formatINR(cart.total)} ${icon('arrow-right', 18)}</button>
            <p class="checkout-terms">By placing this order you agree to our <a href="/policies/terms">Terms of Service</a>, <a href="/policies/privacy">Privacy Policy</a> and <a href="/policies/refund">Refund Policy</a>.</p>
          </form>
        </div>

        <aside class="checkout-summary" aria-labelledby="checkout-summary-title">
          <div class="checkout-summary-head"><span class="eyebrow">Your order</span><h2 id="checkout-summary-title">${pluralize(cart.count, 'item')} in your bag</h2></div>
          <ul class="checkout-items">
            ${cart.items
              .map(
                (item) => `
              <li>
                <span class="checkout-item-media"><img src="${escapeHtml(item.image)}" alt="" width="70" height="88" loading="lazy"><span class="checkout-item-qty">${item.quantity}</span></span>
                <span class="checkout-item-info"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.variant_label)} · ${formatINR(item.unit_price)}</small></span>
                <span class="checkout-item-price">${formatINR(item.line_total)}</span>
              </li>`
              )
              .join('')}
          </ul>
          <dl class="summary-rows">
            <div><dt>Subtotal</dt><dd>${formatINR(cart.subtotal)}</dd></div>
            <div><dt>Shipping</dt><dd>${cart.shipping === 0 ? '<span class="free-ship">Complimentary</span>' : formatINR(cart.shipping)}</dd></div>
            <div class="summary-total"><dt>Total</dt><dd>${formatINR(cart.total)}</dd></div>
          </dl>
          <p class="summary-tax">MRP inclusive of all taxes.</p>
          <div class="checkout-summary-note">${icon('truck', 17)} <span>${cart.shipping === 0 ? 'Complimentary standard shipping included.' : `Standard shipping of ${formatINR(cart.shipping)} included. Add ${formatINR(cart.free_shipping_remaining)} more for free shipping.`}</span></div>
        </aside>
      </div>
    </div>`;

  return pageShell({
    title: 'Checkout',
    description: 'Complete your Senfluve order. Demo checkout — no real payment is collected.',
    body,
    page: 'checkout',
    site,
    cart,
    user,
    hideNewsletter: true,
    noindex: true,
    canonicalPath: '/checkout',
  });
}

/* ───────────────────────────── ORDER CONFIRMATION ───────────────────────────── */

function orderPage({ site, cart, user, order, isNew = false }) {
  const discovery = getDiscoverySet();
  const fullAddress = [
    `${order.first_name} ${order.last_name}`,
    order.address1,
    order.address2,
    `${order.city}, ${order.state} ${order.pincode}`,
    order.country,
  ].filter(Boolean);
  const events = order.events || [];
  const body = `
    <section class="order-page section-sm" data-order-page>
      <div class="page-shell order-wrap">
        <div class="order-hero reveal">
          <span class="order-success-icon">${icon('check', 28)}</span>
          <span class="eyebrow">${isNew ? 'Order confirmed' : 'Order details'}</span>
          <h1 class="page-title">Thank you, <em>${escapeHtml(order.first_name)}.</em></h1>
          <p>${isNew ? `Your order <strong>${escapeHtml(order.order_number)}</strong> is confirmed and on its way to our Pune studio. A confirmation has been recorded for <strong>${escapeHtml(order.email)}</strong>.` : `Here’s the latest on order <strong>${escapeHtml(order.order_number)}</strong>.`}</p>
          <div class="order-hero-meta">
            <span><small>Order</small><strong>${escapeHtml(order.order_number)}</strong></span>
            <span><small>Placed</small><strong>${formatDateTime(order.created_at)}</strong></span>
            <span><small>Payment</small>${paymentBadge(order.payment_status)}</span>
            <span><small>Fulfillment</small>${fulfillmentBadge(order.fulfillment_status)}</span>
          </div>
        </div>

        ${order.payment_status === 'pending' ? `<div class="checkout-demo-note order-demo-note">${icon('sparkle', 17)} <p><strong>Demo order.</strong> No real payment is due. ${order.payment_method === 'cod' ? 'Cash on Delivery is marked as pending until the store team confirms it.' : 'UPI is shown for demonstration; payment is marked as pending until the store team confirms it.'}</p></div>` : ''}

        <div class="order-layout">
          <div class="order-main">
            <section class="order-card">
              <div class="order-card-head"><h2>Items in this order</h2><span>${pluralize(order.items.reduce((s, i) => s + i.quantity, 0), 'item')}</span></div>
              <ul class="order-items">
                ${order.items
                  .map(
                    (item) => `
                  <li>
                    <a class="order-item-media" href="${item.slug ? `/product/${escapeHtml(item.slug)}` : '/shop'}"><img src="${escapeHtml(item.image || `/media/bottle/${item.slug}.svg?view=1`)}" alt="" width="76" height="95" loading="lazy"></a>
                    <div class="order-item-info"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.label)} · Qty ${item.quantity} · ${formatINR(item.unit_price)} each</small></div>
                    <span class="order-item-total">${formatINR(item.line_total)}</span>
                  </li>`
                  )
                  .join('')}
              </ul>
              <dl class="summary-rows order-totals">
                <div><dt>Subtotal</dt><dd>${formatINR(order.subtotal)}</dd></div>
                <div><dt>Shipping</dt><dd>${order.shipping === 0 ? '<span class="free-ship">Complimentary</span>' : formatINR(order.shipping)}</dd></div>
                <div class="summary-total"><dt>Total</dt><dd>${formatINR(order.total)}</dd></div>
              </dl>
              <p class="summary-tax">MRP inclusive of all taxes.</p>
            </section>

            <section class="order-card">
              <div class="order-card-head"><h2>Order timeline</h2><span>${pluralize(events.length, 'update')}</span></div>
              <ol class="order-timeline">
                ${events
                  .map(
                    (event, index) => `
                  <li class="${index === events.length - 1 ? 'is-latest' : ''}">
                    <span class="timeline-dot" aria-hidden="true"></span>
                    <div><strong>${escapeHtml(event.message)}</strong><small>${formatDateTime(event.created_at)}</small></div>
                  </li>`
                  )
                  .join('')}
              </ol>
            </section>
          </div>

          <aside class="order-side">
            <section class="order-card">
              <h2>Shipping address</h2>
              <address class="order-address">${fullAddress.map((line) => `<span>${escapeHtml(line)}</span>`).join('')}</address>
              <p class="order-contact-line">${icon('phone', 15)} ${escapeHtml(order.phone)}<br>${icon('mail', 15)} ${escapeHtml(order.email)}</p>
              ${order.tracking_number ? `<div class="tracking-box"><small>Tracking reference</small><strong>${escapeHtml(order.tracking_number)}</strong></div>` : ''}
            </section>
            <section class="order-card">
              <h2>Payment</h2>
              <p class="order-payment-method">${escapeHtml(order.payment_method === 'upi' ? 'UPI (demo)' : 'Cash on Delivery')}</p>
              <p class="order-muted">${order.payment_status === 'paid' ? 'Payment has been marked as received.' : order.payment_status === 'refunded' ? 'This order has been refunded.' : 'Payment is pending confirmation from the store team.'}</p>
            </section>
            ${order.notes ? `<section class="order-card"><h2>Your note</h2><p class="order-muted">${escapeHtml(order.notes)}</p></section>` : ''}
            <div class="order-actions">
              <a class="btn btn-primary btn-block" href="/shop">Continue shopping ${icon('arrow-right', 16)}</a>
              ${user ? `<a class="btn btn-outline btn-block" href="/account">View all my orders</a>` : `<a class="btn btn-outline btn-block" href="/account#track">Track or manage this order</a>`}
            </div>
          </aside>
        </div>
      </div>
    </section>`;

  return pageShell({
    title: `Order ${order.order_number}`,
    description: 'Your Senfluve order details.',
    body,
    page: 'order',
    site,
    cart,
    user,
    discovery,
    noindex: true,
    hideNewsletter: true,
  });
}

/* ───────────────────────────── ACCOUNT ───────────────────────────── */

function accountPage({ site, cart, user, orders = [], ok = '', error = '', values = {} }) {
  const discovery = getDiscoverySet();
  const okMessages = {
    registered: 'Your account is ready. Welcome to Senfluve.',
    loggedin: 'Welcome back.',
    loggedout: 'You’ve been signed out.',
  };
  const errorMessages = {
    login: 'That email and password don’t match. Please try again.',
    register: 'Please check your details. Passwords need at least 8 characters.',
    exists: 'An account with that email already exists. Try signing in instead.',
    lookup: 'We couldn’t find an order with that number and email. Please check and try again.',
  };

  // Credential hints are for local/demo use only; hide them in production unless explicitly enabled.
  const demoLoginVisible = showDemoCredentials() && !process.env.DEMO_EMAIL && !process.env.DEMO_PASSWORD;
  const loginEmail = String(process.env.DEMO_EMAIL || 'demo@senfluve.com').trim().toLowerCase();
  const loginPassword = process.env.DEMO_PASSWORD || 'demo1234';

  let accountBody = '';
  if (user) {
    accountBody = `
      <section class="account-card account-dashboard">
        <div class="account-welcome">
          <div>
            <span class="eyebrow">My account</span>
            <h2 class="page-title">Hello, <em>${escapeHtml(user.name.split(' ')[0])}.</em></h2>
            <p>Signed in as <strong>${escapeHtml(user.email)}</strong></p>
          </div>
          <form method="post" action="/account/logout"><button type="submit" class="btn btn-outline btn-small">Sign out</button></form>
        </div>
        <div class="account-orders-head"><h2>Order history</h2><span>${pluralize(orders.length, 'order')}</span></div>
        ${
          orders.length
            ? `<div class="account-orders">
                ${orders
                  .map(
                    (order) => `
                  <a class="account-order" href="/orders/${encodeURIComponent(order.order_number)}">
                    <span class="account-order-number"><strong>${escapeHtml(order.order_number)}</strong><small>${formatDate(order.created_at, { short: true })}</small></span>
                    <span class="account-order-meta">${pluralize(order.item_count || 0, 'item')}</span>
                    <span class="account-order-status">${orderBadges(order)}</span>
                    <span class="account-order-total">${formatINR(order.total)}</span>
                    ${icon('arrow-right', 16)}
                  </a>`
                  )
                  .join('')}
              </div>`
            : `<div class="empty-state empty-state-compact"><span class="empty-emblem">${icon('package', 26)}</span><h3>No orders yet.</h3><p>When you place an order, it will appear here with its latest status.</p><a class="btn btn-primary btn-small" href="/shop">Start exploring</a></div>`
        }
        <div class="account-perks">
          <div>${icon('truck', 20)}<span><strong>Track every order</strong><small>Payment and fulfillment status, updated by our team.</small></span></div>
          <div>${icon('heart', 20)}<span><strong>Faster next time</strong><small>Your contact details are remembered at checkout.</small></span></div>
        </div>
      </section>`;
  } else {
    const err = values.error || error;
    accountBody = `
      ${
        ok
          ? `<div class="form-alert form-alert-success account-alert" role="status">${icon('check', 19)}<div><strong>${escapeHtml(okMessages[ok] || 'All set.')}</strong></div></div>`
          : ''
      }
      ${
        err
          ? `<div class="form-alert form-alert-error account-alert" role="alert">${icon('close', 18)}<div><strong>${escapeHtml(errorMessages[err] || 'Something needs your attention.')}</strong></div></div>`
          : ''
      }
      <div class="account-auth-grid">
        <section class="account-card">
          <span class="eyebrow">Welcome back</span>
          <h2 class="account-card-title">Sign in</h2>
          <p class="account-card-lead">View your orders, their payment status and tracking in one place.</p>
          <form method="post" action="/account/login" class="auth-form">
            <div class="field"><label for="login-email">Email address</label><input id="login-email" name="email" type="email" autocomplete="email" required value="${escapeHtml(values.login_email || '')}" placeholder="you@example.com"></div>
            <div class="field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" autocomplete="current-password" required placeholder="Your password"></div>
            <button type="submit" class="btn btn-primary btn-block">Sign in ${icon('arrow-right', 16)}</button>
          </form>
          ${
            demoLoginVisible
              ? `<div class="demo-credentials">${icon('sparkle', 16)}<p><strong>Demo customer</strong><span>${escapeHtml(loginEmail)} &nbsp;·&nbsp; ${escapeHtml(loginPassword)}</span></p></div>`
              : ''
          }
        </section>

        <section class="account-card">
          <span class="eyebrow">New to Senfluve</span>
          <h2 class="account-card-title">Create an account</h2>
          <p class="account-card-lead">Save your details for a faster checkout and keep a record of every order.</p>
          <form method="post" action="/account/register" class="auth-form">
            <div class="field"><label for="reg-name">Full name</label><input id="reg-name" name="name" type="text" autocomplete="name" required value="${escapeHtml(values.reg_name || '')}" placeholder="Your full name"></div>
            <div class="field"><label for="reg-email">Email address</label><input id="reg-email" name="email" type="email" autocomplete="email" required value="${escapeHtml(values.reg_email || '')}" placeholder="you@example.com"></div>
            <div class="field"><label for="reg-phone">Phone <small>(optional)</small></label><input id="reg-phone" name="phone" type="tel" autocomplete="tel" value="${escapeHtml(values.reg_phone || '')}" placeholder="+91 98765 43210"></div>
            <div class="field"><label for="reg-password">Password <small>(min. 8 characters)</small></label><input id="reg-password" name="password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></div>
            <button type="submit" class="btn btn-gold btn-block">Create account ${icon('arrow-right', 16)}</button>
          </form>
        </section>
      </div>`;
  }

  const body = `
    <section class="page-banner page-banner-compact">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">${user ? 'Your account' : 'Account & orders'}</span>
          <h1 class="page-title">${user ? 'Your scent <em>journal.</em>' : 'Your orders, <em>all in one place.</em>'}</h1>
          <p>${user ? 'Track what’s on its way, revisit past orders and keep your details ready for next time.' : 'Sign in to see your order history, or track a guest order with your order number and email.'}</p>
        </div>
      </div>
    </section>

    <section class="section-sm account-section">
      <div class="page-shell">
        ${accountBody}
        <section class="track-card" id="track">
          <div class="track-card-copy">
            <span class="eyebrow">Guest order lookup</span>
            <h2>Track an order</h2>
            <p>Enter the order number from your confirmation and the email you used at checkout.</p>
          </div>
          <form method="post" action="/account/lookup" class="track-form">
            <div class="field"><label for="track-number">Order number</label><input id="track-number" name="order_number" type="text" required placeholder="SF-1001" value="${escapeHtml(values.track_number || '')}"></div>
            <div class="field"><label for="track-email">Email address</label><input id="track-email" name="email" type="email" required placeholder="you@example.com" value="${escapeHtml(values.track_email || '')}"></div>
            <button type="submit" class="btn btn-primary">View order ${icon('arrow-right', 16)}</button>
          </form>
        </section>
      </div>
    </section>`;

  return pageShell({
    title: 'Account',
    description: 'Sign in to your Senfluve account, view your orders or track a guest order.',
    body,
    page: 'account',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/account',
    noindex: true,
  });
}

/* ───────────────────────────── POLICIES ───────────────────────────── */

function policyPage({ site, cart, user, key }) {
  const policy = POLICIES[key];
  if (!policy) return notFoundPage({ site, cart, user });
  const discovery = getDiscoverySet();
  const body = `
    <section class="page-banner page-banner-compact page-banner-policy">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">${escapeHtml(policy.eyebrow)} · Last updated ${escapeHtml(policy.updated)}</span>
          <h1 class="page-title">${escapeHtml(policy.title)}</h1>
          <p>${escapeHtml(policy.summary)}</p>
        </div>
      </div>
    </section>
    <section class="section-sm policy-section">
      <div class="page-shell policy-layout">
        <nav class="policy-nav" aria-label="Policies">
          <span class="eyebrow">Policies</span>
          ${POLICY_ORDER.map(
            (k) => `<a href="/policies/${k}" class="${k === key ? 'is-active' : ''}" ${k === key ? 'aria-current="page"' : ''}>${escapeHtml(POLICIES[k].title)} ${icon('arrow-right', 14)}</a>`
          ).join('')}
          <div class="policy-help">${icon('mail', 18)}<p>Still have a question? <a href="/contact">Contact our team</a>.</p></div>
        </nav>
        <article class="policy-content reveal">
          <div class="policy-demo-note">${icon('sparkle', 17)} <p><strong>Demo policy.</strong> This content is sample copy for the Senfluve demonstration store. Have it reviewed by a qualified legal professional before accepting real orders.</p></div>
          ${policy.body}
        </article>
      </div>
    </section>`;

  return pageShell({
    title: policy.title,
    description: policy.summary,
    body,
    page: 'policy',
    site,
    cart,
    user,
    discovery,
    canonicalPath: `/policies/${key}`,
  });
}

/* ───────────────────────────── SEARCH & 404 ───────────────────────────── */

function searchPage({ site, cart, user, q }) {
  const discovery = getDiscoverySet();
  const query = String(q || '').trim().slice(0, 80);
  const products = query ? listProducts({ q: query }) : [];
  const body = `
    <section class="page-banner page-banner-compact">
      <div class="page-shell page-banner-inner">
        <div class="page-banner-copy reveal">
          <span class="eyebrow">Search</span>
          <h1 class="page-title">${query ? `Results for <em>“${escapeHtml(query)}”</em>` : 'What are you <em>looking for?</em>'}</h1>
          <p>${query ? `${pluralize(products.length, 'fragrance')} found in the collection.` : 'Search by mood, note, product name or who it’s for.'}</p>
          <form class="search-page-form" action="/search" method="get" role="search">
            <label class="sr-only" for="search-page-input">Search fragrances</label>
            <input id="search-page-input" name="q" type="search" value="${escapeHtml(query)}" placeholder="Try “woody”, “rose” or “gift”">
            <button type="submit" class="btn btn-primary">Search</button>
          </form>
        </div>
      </div>
    </section>
    <section class="section-sm">
      <div class="page-shell">
        ${
          !query
            ? `<div class="empty-state"><span class="empty-emblem">${icon('search', 28)}</span><h2>Begin with a mood or a note.</h2><p>Popular searches: Fresh, Woody, Floral, Warm, rose, vanilla, gift.</p><div class="empty-actions"><a class="btn btn-primary" href="/shop">Shop all fragrances</a><a class="btn btn-outline" href="/shop?mood=Woody">Explore Woody</a></div></div>`
            : products.length
              ? `<div class="product-grid product-grid-4">${products.map(renderProductCard).join('')}</div>`
              : `<div class="empty-state"><span class="empty-emblem">${icon('search', 28)}</span><h2>Nothing matched “${escapeHtml(query)}”.</h2><p>Try a broader word like “fresh”, “woody”, “floral” or “warm”, or browse the full collection.</p><div class="empty-actions"><a class="btn btn-primary" href="/shop">Shop all fragrances</a></div></div>`
        }
      </div>
    </section>`;

  return pageShell({
    title: query ? `Search: ${query}` : 'Search',
    description: 'Search Senfluve fragrances by mood, note or name.',
    body,
    page: 'search',
    site,
    cart,
    user,
    discovery,
    canonicalPath: '/search',
    noindex: true,
  });
}

function notFoundPage({ site, cart, user }) {
  const discovery = getDiscoverySet();
  const body = `
    <section class="section notfound-section">
      <div class="page-shell">
        <div class="notfound-inner reveal">
          <span class="notfound-code" aria-hidden="true">404</span>
          <span class="eyebrow">A scent trail that ends here</span>
          <h1 class="page-title">This page has <em>evaporated.</em></h1>
          <p>The page you’re looking for doesn’t exist or may have moved. Let’s get you back to something beautiful.</p>
          <div class="empty-actions">
            <a class="btn btn-primary" href="/shop">Shop the collection ${icon('arrow-right', 16)}</a>
            <a class="btn btn-outline" href="/">Return home</a>
          </div>
        </div>
      </div>
    </section>`;

  return pageShell({
    title: 'Page not found',
    description: 'The page you were looking for could not be found.',
    body,
    page: 'notfound',
    site,
    cart,
    user,
    discovery,
    noindex: true,
  });
}

module.exports = {
  MOOD_META,
  INDIAN_STATES,
  shopUrl,
  homePage,
  shopPage,
  productPage,
  cartPage,
  aboutPage,
  contactPage,
  checkoutPage,
  orderPage,
  accountPage,
  policyPage,
  searchPage,
  notFoundPage,
};
