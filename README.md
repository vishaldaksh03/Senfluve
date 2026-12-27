# Senfluve — Luxury Fragrance Storefront + Admin Panel (Coded Demo)

A complete, self-contained demonstration store for **Senfluve**, a fictional eau de parfum house in Pune, India. It pairs a server-rendered luxury storefront with a Shopify-style admin panel where an admin can manage orders end to end — plus products, customers, reviews, contact messages, newsletter subscribers and storefront settings.

No Shopify, no framework, no runtime dependencies: **Node.js built-ins only** (`node:http`, `node:sqlite`, `node:crypto`), server-rendered HTML with a vanilla-JS progressive enhancement layer, and a separate vanilla-JS admin SPA.

> **Live deployment:** **<https://senfluve-store.onrender.com>** (Render free plan, Singapore) — see [DEPLOY.md](DEPLOY.md). The free instance sleeps after 15 minutes without traffic (first visit can take up to a minute), and demo data resets on restart/redeploy.

> **Demo notice.** Everything in this project is sample data. Products ("Demo 1" – "Demo 10", "Discovery Set"), prices, stock, reviews, customers, orders and contact details are invented for demonstration. Payments are **demo Cash on Delivery / UPI only** — no real payment is ever collected and the app never asks for card numbers, CVV, bank details, UPI PINs or PAN. The storefront footer carries a visible demo notice.

---

## Quick start

**Requirements:** Node.js **22.5 or newer** (uses the built-in `node:sqlite` module; tested on Node 22.18, Windows). Chrome is only needed for the browser end-to-end tests.

```powershell
# from the project folder
npm.cmd install        # installs playwright-core (dev-only, for tests); nothing at runtime
npm.cmd run reset      # create/refresh the demo database in data/senfluve.db
npm.cmd start          # http://127.0.0.1:3000
```

On macOS / Linux use `npm install`, `npm run reset`, `npm start` instead.

| Where | URL | Credentials |
| --- | --- | --- |
| Storefront | <http://127.0.0.1:3000/> | — |
| Admin panel | <http://127.0.0.1:3000/admin> | `admin@senfluve.com` / `admin1234` |
| Customer account | <http://127.0.0.1:3000/account> | `demo@senfluve.com` / `demo1234` (Aarav Kulkarni) |

If `data/senfluve.db` is missing or empty on first start, the server creates it and seeds the demo data automatically. Run `npm run reset` any time you want a clean slate.

---

## What's inside

### Storefront (`/`)

- **Home** — announcement bar (from settings), sticky header with search, bag count and account link, three-slide hero (Signature / Evening / Gifting; 6-second crossfade, dots, arrows, autoplay continues over the hero and pauses over controls; a pause/play button and `prefers-reduced-motion` support; works without JS), endless product marquee, “Shop by mood” (Fresh / Woody / Floral / Warm), four bestsellers with 20 ml / 50 ml switch and add-to-bag, Discovery Set banner (rendered only when that product exists), four trust points, reviews section (hidden automatically when no reviews are published), newsletter sign-up and a full footer.
- **Shop** (`/shop`) — filters for mood and Men / Women / Unisex, five sort orders, live result count, active-filter chips and a clearable empty state. Two columns on phones, three beside the filter rail on desktop. Works with plain links and forms (no JS required).
- **Product** (`/product/:slug`) — gallery with thumbnails, price + “MRP inclusive of all taxes”, size selector (20 ml ₹399 / 50 ml ₹699 for the perfumes, ₹299 for the Discovery Set), quantity stepper, add to bag, buy now, notes (top / heart / base), longevity when set, how to wear, shipping & safety accordions, related fragrances and a sticky add-to-bag bar on mobile. Prices and stock are always read from the database.
- **Bag** — slide-in cart drawer on every page plus a full `/cart` page with quantity controls, remove, shipping progress, free-shipping threshold and order summary.
- **Checkout** (`/checkout`) → **Order confirmation** (`/orders/:number`) — validated contact and address form, demo COD / UPI payment options, server-side stock check and order creation. Buyers can reopen their confirmation via a signed access cookie; guests can also look up an order from the account page.
- **About**, **Contact** (stores messages for the admin), **Search** (`/search?q=…`), **Account** (sign in, register, order history, guest order lookup), **policies** (`/policies/privacy`, `/policies/terms`, `/policies/shipping`, `/policies/refund`), branded 404.
- **Progressive enhancement** — every flow (add to bag, update quantity, newsletter, contact, checkout, sign in / register / lookup) is a real HTML form that works with JavaScript disabled. When JS is available it upgrades to in-page updates: AJAX cart drawer, inline validation, filter focus management, search overlay, accessible hero controls.
- **Accessibility & responsiveness** — skip link, landmarks, labelled controls, visible focus styles, 44 px minimum touch targets, focus trapping in the drawer/menu/sidebar, reduced-motion handling, and layouts verified from 360 px to 1440 px with no horizontal scrolling.
- **Self-hosted assets** — fonts, CSS, JS, photographs and generated SVG art are all served locally. No external requests at runtime.

### Admin panel (`/admin`)

A hash-routed single-page app (sign in at `/admin`) in the Shopify-admin mould: dark sidebar, top bar with global search, dense data tables, detail drawers and modals, and a responsive phone layout with an off-canvas sidebar.

| Route | What you can do |
| --- | --- |
| `#/dashboard` | Sales and order metrics for 7 / 30 / 90 days, daily sales chart, recent orders, top products, low-stock list, unfulfilled / unpaid queues. |
| `#/orders` | Status tabs (All, Unfulfilled, Fulfilled, Cancelled, Unpaid, Paid, Refunded) with counts, plus search by order number, name, email or city. Open an order to update **payment status** (pending / paid / refunded), **fulfilment status** (unfulfilled / fulfilled / cancelled), **tracking number**, **admin note**, and read the automatic **timeline** of every change. |
| `#/products` | Create, edit, publish/unpublish (active ↔ draft) and delete products; edit sizes, prices, stock, SKUs, notes, description, mood, audience, badges, bottle colour and image URLs with live bottle preview. |
| `#/customers` | Registered customers and guest buyers aggregated from orders: order count, total spent, contact details, orders list. |
| `#/reviews` | Create, edit, publish / hide / delete reviews and choose whether a review is featured on the home page. |
| `#/messages` | Contact-form inbox with new / read / closed statuses and delete. |
| `#/subscribers` | Newsletter list with search and delete. |
| `#/settings` | Store contact details, grievance officer, tagline, founder story, About intro, shipping fee, free-shipping threshold, announcement bar items and the three hero slides. Saving updates the storefront immediately. |
| `#/search?q=…` | Global search across orders, products and customers. |

Menu badges show unfulfilled orders and new messages at a glance.

---

## Demo data

`npm run reset` seeds `data/senfluve.db` with:

- **11 products** — “Demo 1” … “Demo 10” eau de parfum (20 ml ₹399, 50 ml ₹699, ₹ value incl. all taxes) plus the **Discovery Set** (5 × 2 ml, ₹299, shown on the home banner).
- **14 orders** `SF-1001` … `SF-1014` across payment and fulfilment states, placed by sample customers (for example `SF-1001` belongs to Ananya Sharma, `ananya.sharma@example.com`). The next storefront order becomes **SF-1015**. The demo customer owns three of them (`SF-1003`, `SF-1006`, `SF-1010`).
- **9 published reviews**, **2 contact messages**, **6 newsletter subscribers**, and two users (admin + demo customer).
- **Settings** — store phone `+91 98765 43210`, email `senfluve@gmail.com`, address “Senfluve Fragrance Studio, 2nd Floor, FC Road, Shivajinagar, Pune, Maharashtra 411005, India”, grievance officer Meera Kulkarni, shipping ₹49 (free over ₹699) and the three hero slides.

All names, emails (`@example.com`), reviews, orders and contact details are fictional demo content. The reviews are written samples, not real customer feedback.

### Resetting

Stop the server, run `npm run reset`, start again. Resetting deletes all changes you made in the storefront or admin and restores the seed. The admin panel is fully functional, so you can also delete the smoke-test artefacts through the UI.

---

## Configuration

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port. |
| `HOST` | `127.0.0.1` | Interface to bind (`0.0.0.0` on a public host / container). |
| `SENFLUVE_DB` | `data/senfluve.db` | SQLite database file. Used by the tests to isolate temp databases. |
| `NODE_ENV` | unset | Set `production` when deployed: `Secure` cookies, demo credential hints hidden. |
| `SITE_URL` | request host | Public origin (e.g. `https://yourdomain.com`) for canonical links, JSON-LD, `robots.txt`, sitemap. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@senfluve.com` / `admin1234` | Admin login created on first seed. Set your own before the first boot on any public host. |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | `demo@senfluve.com` / `demo1234` | Demo customer login created on first seed. |
| `TRUST_PROXY` | unset | Set `1` behind Render/Railway/a reverse proxy so login throttling uses the forwarded client IP. |
| `SHOW_DEMO_CREDENTIALS` | unset | Set `1` to keep showing demo login hints even when `NODE_ENV=production`. |

The demo `--reset` script (`npm run reset`) honours `SENFLUVE_DB` and the credential variables too. If the database is empty on boot, the app seeds it automatically.

Sessions and cookies:

- Customer and admin sessions are stored in SQLite (`sessions`) and referenced by an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production).
- The cart, order access and auth cookies are HMAC-signed with an `app_secret` generated into the database on first use.
- Passwords are hashed with `scrypt` and a per-user salt, and repeated failed sign-ins are throttled per client IP.

### Deploying to your own domain

See **[DEPLOY.md](DEPLOY.md)** for a step-by-step guide: one-click deployment on **Render** (free plan, no card required, live at `https://senfluve-store.onrender.com`), optional custom domain, and alternatives (Railway / a VPS with Docker). The repo includes a `Dockerfile` (SQLite volume at `/data`) and a Render Blueprint (`render.yaml`).

---

## Project structure

```
server.js                 HTTP server, routing, SSR pages, cart/checkout/account handlers, media & static
Dockerfile                Production image (Node 22, no build step, SQLite volume at /data)
render.yaml               Render Blueprint (free Docker service, generated admin password; paid disk lines commented)
DEPLOY.md                 Hosting guide: Render / Railway / VPS + GoDaddy DNS
src/
  seed.js                 Demo data + --reset
  admin-api.js            JSON API for the admin SPA (auth, orders, products, customers, reviews, …)
  lib/
    db.js                 node:sqlite connection, schema, migrations, tx helper
    auth.js               scrypt hashing, sessions, requireAdmin
    signing.js            HMAC-signed cookies / app secret
    catalog.js            products, variants, stock, reviews, filtering & search
    cart.js               server-side cart pricing, shipping rules, drawer markup data
    orders.js             order creation, status updates, timeline, dashboard overview, customers
    content.js            site settings, contact messages, newsletter subscribers
    art.js                generated bottle & mood SVG artwork
    http.js, util.js      request parsing, JSON responses, formatting helpers
  content/policies.js     Privacy, Terms, Shipping, Refund policy copy
  views/
    components.js         layout, header, footer, announcement bar, hero, product card, cart drawer
    pages.js              page templates (home, shop, product, cart, checkout, order, about, …)
public/
  admin/index.html        Admin SPA shell
  assets/css/             store-*.css (storefront), admin.css, fonts.css
  assets/js/              store.js (storefront), admin-*.js (admin SPA)
  assets/fonts/           self-hosted woff2 files
  assets/images/          demo photographs + favicon
tests/
  smoke.js                HTTP-only smoke suite (215 checks, temp DB)
  e2e.js                  Playwright orchestrator → suites/ (4 browser suites)
data/
  senfluve.db             Created by reset/start (git-ignored)
  image-candidates/       Reference photo candidates used while picking demo images (not served)
```

Key routes: `/`, `/shop`, `/product/:slug`, `/cart`, `/checkout`, `/orders/:number`, `/about`, `/contact`, `/search`, `/account`, `/policies/:name`, `/media/bottle/:slug.svg`, `/media/mood/:mood.svg`, `/api/search`, `/robots.txt`, `/sitemap.xml`, `/admin`, `/api/admin/*`.

---

## Tests

Both suites run against **temporary databases and throwaway servers on free ports**, so they never touch `data/senfluve.db` and can run while your dev server is up.

```powershell
npm.cmd run test:smoke      # ~5 seconds, no browser needed — 215 HTTP checks
npm.cmd run test:e2e        # ~4–5 minutes, launches system Chrome headless
```

**Smoke (`tests/smoke.js`)** walks the full stack over HTTP: server-rendered pages, assets and path-traversal blocking, generated art, cart maths, checkout validation and order placement, newsletter and contact forms (AJAX + no-JS), customer login / registration / lookup, admin auth gate, overview metrics, order status / tracking / notes / timeline, product draft → publish → delete lifecycle, reviews visibility, messages, subscribers, settings round-trip to the storefront, and global search. Ends with `215/215 smoke checks passed`.

**End-to-end (`tests/e2e.js`)** runs four Playwright suites, each on its own fresh database:

1. `storefront desktop` — home interactions, filters, product page, cart drawer, checkout, search, account, contact, policies, console errors.
2. `storefront mobile, reduced motion & no-JS` — 390 px flows, sticky add bar, reduced-motion checks, and no-JS add-to-cart / newsletter / contact / checkout / account.
3. `admin desktop` — sign-in, every admin route, order editing, product CRUD, reviews, messages, subscribers, settings.
4. `admin mobile & responsive` — 390 px layout, off-canvas sidebar focus management, table scroll regions, width sweep 360 / 390 / 768 / 1024 / 1440 with no horizontal overflow.

Options:

- `node tests/e2e.js --suite admin` — run suites whose name contains `admin`.
- `set E2E_SHOTS_DIR=C:\some\folder` — keep screenshots (default: temporary folder, removed afterwards).
- `set E2E_KEEP_TMP=1` — keep the temp DB and server logs for debugging.
- `set CHROME_PATH=…` — point at a specific Chrome/Chromium binary if auto-discovery fails (Windows, macOS and common Linux paths are probed).

---

## Design system

- **Palette** — ink `#121110`, dark panel `#1B1917`, footer `#0C0B0A`, ivory `#F5F0E7`, paper `#FBF8F2`, border `#E6DFD2`, gold `#C9A96E`, champagne `#E8D9B8`, bronze `#8A6A36`, muted `#5E574E`. Max content width 1440 px.
- **Type** — Unbounded (wordmark), Cormorant Garamond (headings, italic accents), DM Sans (body and buttons). All self-hosted in `public/assets/fonts/` (SIL Open Font License, via Google Fonts).
- **Buttons** — square corners, uppercase, wide letter-spacing, minimum 44 px tall; small labels are 12 px uppercase bronze/gold.
- **Imagery** — each perfume’s bottle art is an SVG generated on the fly at `/media/bottle/:slug.svg` (tinted by the product’s `bottle_color`; the admin preview can pass `?color=&name=&type=` for unsaved products), with matching mood art at `/media/mood/:mood.svg`. Three demo photographs (`about-hero.jpg`, `about-studio.jpg`, `discovery-set.jpg`) were sourced from **Pexels** under the Pexels license and are bundled locally; alternates considered during design remain in `data/image-candidates/` and are not served.

---

## Limitations & notes

- **Demonstration only.** No payment gateway, no real charges, no transactional email or SMS, no shipment carrier integration. Order confirmation is shown on screen and recorded in the admin panel.
- **Single admin role.** Any admin session has full access; there are no staff roles or audit log beyond the per-order timeline.
- **Images are URL- or colour-driven.** There is no file-upload pipeline; product photos are entered as paths/URLs, otherwise the generated bottle art is used.
- **Local SQLite storage.** Data lives in `data/senfluve.db`; back up or reset that single file. It is not intended for multi-instance production deployment as configured.
- **Not production-hardened.** Before any real deployment you would add HTTPS with `Secure` cookies, CSRF tokens, rate limiting, stricter CSP/headers, email verification and password reset. The demo credentials in this README and on the sign-in pages must not ship to production.
- **Strict Node requirement.** `node:sqlite` needs Node 22.5+; the npm scripts pass `--disable-warning=ExperimentalWarning` to hide the module’s experimental warning.
- **No analytics or tracking.** Nothing leaves the machine at runtime.
