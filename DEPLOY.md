# Deploying Senfluve on your GoDaddy domain

**Short answer:** keep the domain at GoDaddy and run the Node app on a Node-friendly host, then point GoDaddy's DNS at that host. GoDaddy's shared cPanel hosting cannot run this app (it does not support persistent Node.js apps); GoDaddy's VPS can, if that's what you have.

| GoDaddy product | What to do |
| --- | --- |
| Domain only | Follow **Option A (Render)** below — recommended. |
| VPS / dedicated server | Follow **Option C** below. |
| Shared web hosting (cPanel) | Not supported for Node.js. Use Option A and leave the hosting unused, or upgrade to a VPS. |

The app ships with a `Dockerfile` and a `render.yaml` blueprint, so no build configuration is needed.

---

## What was prepared for public use

- **First-boot seeding** — on an empty database the app creates the schema and seeds the demo catalogue automatically.
- **Your own credentials** — the seed admin/customer logins can be set with environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_EMAIL`, `DEMO_PASSWORD`) before the first start. Setting `ADMIN_PASSWORD` disables the default `admin1234` login entirely.
- **Demo hints hidden in production** — with `NODE_ENV=production` the storefront account page and admin sign-in page no longer print demo credentials, and the boot log no longer prints passwords.
- **Correct public URLs** — `SITE_URL` (e.g. `https://yourdomain.com`) drives canonical links, Open Graph URLs, JSON-LD, `robots.txt` and the sitemap.
- **Secure cookies** — session, cart and order-access cookies get the `Secure` flag when `NODE_ENV=production` (HTTPS only).
- **Login throttling** — repeated failed sign-ins are limited per client IP (set `TRUST_PROXY=1` behind a proxy/platform so the real visitor IP is used).
- **Security headers** — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.

The storefront still shows the honest “Demonstration storefront — sample data” notice in the footer, and payments remain demo COD/UPI only.

### Environment variables

| Variable | Recommended value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables `Secure` cookies and hides demo credential hints. |
| `SITE_URL` | `https://yourdomain.com` | Public origin, no trailing slash. Falls back to the request host if unset. |
| `ADMIN_EMAIL` | your email | Admin sign-in email. Default `admin@senfluve.com`. |
| `ADMIN_PASSWORD` | a strong password (≥ 8 chars) | Set **before the first boot**. Falls back to `admin1234` if unset — never rely on that for a public site. |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | optional | Customer demo account. Default `demo@senfluve.com` / `demo1234`. |
| `TRUST_PROXY` | `1` on Render/Railway/proxy | Use `X-Forwarded-For` for login throttling. |
| `HOST` | `0.0.0.0` | Already set in the `Dockerfile`. |
| `PORT` | platform-provided | Defaults to `3000`. |
| `SENFLUVE_DB` | `/data/senfluve.db` | Already set in the `Dockerfile` (points at the persistent volume). |
| `SHOW_DEMO_CREDENTIALS` | `1` (optional) | Shows the demo login hints even in production (demo/portfolio deployments only). |

> The admin and customer accounts are created when the database is **first seeded**. Changing `ADMIN_PASSWORD` later does not change an existing account — reset the data (see below) or recreate the volume to apply new credentials.

---

## Option A — Render (recommended)

Render runs the `Dockerfile`, gives you an HTTPS URL immediately, and a 1 GB persistent disk keeps your SQLite data.

### 1. Put the project on GitHub

Create an empty repository on GitHub (private is fine), then in this folder:

```powershell
git init
git add .
git commit -m "Senfluve store"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

`.gitignore` already excludes `node_modules/`, the local database and temporary files.

### 2. Deploy the Blueprint

1. Sign in at <https://dashboard.render.com> (GitHub sign-in is easiest).
2. **New → Blueprint**, pick your repository, click **Apply**.
3. Render reads `render.yaml` and asks for these values:
   - `SITE_URL` → `https://yourdomain.com` (use `https://www.yourdomain.com` if you prefer the `www` version as primary)
   - `ADMIN_EMAIL` → the email you want to sign in with
   - `ADMIN_PASSWORD` → a strong password you choose
   - `DEMO_EMAIL` / `DEMO_PASSWORD` → leave blank for the defaults, or set your own
4. Keep the suggested **Starter** instance with the 1 GB disk (persistent data needs a paid instance). Apply and wait for the first deploy.
5. Open `https://<service-name>.onrender.com` and check:
   - storefront loads,
   - `/admin` signs in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you entered,
   - the default `admin1234` no longer works.

> **Free demo alternative:** in `render.yaml` change `plan: starter` to `plan: free` and delete the `disk:` block. Without a disk the database resets on every deploy or idle restart, and the app simply re-seeds itself — fine for a portfolio demo, not for keeping orders.

### 3. Add your GoDaddy domain in Render

1. Render service → **Settings → Custom Domains → + Add Custom Domain**.
2. Enter your apex domain, e.g. `yourdomain.com`. Render automatically adds `www.yourdomain.com` and redirects it to whichever version you added first.
3. Leave this page open — it shows the exact DNS records to create.

### 4. Point GoDaddy DNS at Render

1. Sign in at GoDaddy → **My Products → Domains** → your domain → **DNS** (or *Manage DNS*).
2. Delete conflicting records for the root and `www` host:
   - any existing **A** records with name `@`,
   - any existing **AAAA** records,
   - any existing **CNAME** record with name `www`,
   - and turn off **Domain Forwarding** / parked-page forwarding if it is enabled.
3. Add these records (TTL 600 or default):

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | `216.24.57.1` |
| CNAME | `www` | `<service-name>.onrender.com` |

4. Back in Render, click **Verify** next to each domain. DNS can take from a few minutes up to a couple of hours to propagate. Render issues and renews the HTTPS certificate automatically.

> Render uses IPv4 only — remove `AAAA` records. If GoDaddy's default parked page or forwarding still resolves, the Render verification will keep asking you to update DNS.

### 5. Final touch

If you entered a placeholder in `SITE_URL`, set it to your final URL (`https://yourdomain.com` or `https://www.yourdomain.com`) under **Environment** and save — Render redeploys automatically. Check `https://yourdomain.com/robots.txt` shows the right `Sitemap:` line.

---

## Option B — Railway (alternative)

1. Push the project to GitHub as above.
2. In <https://railway.com>: **New Project → Deploy from GitHub repo** and pick the repository. Railway detects the `Dockerfile`.
3. Add a **Volume** and mount it at `/data`.
4. Add variables: `SITE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `TRUST_PROXY=1`, and optionally `DEMO_EMAIL` / `DEMO_PASSWORD`. (`NODE_ENV`, `HOST`, `PORT` and `SENFLUVE_DB` are already set by the `Dockerfile`; Railway provides `PORT`.)
5. **Settings → Networking → Custom Domain** → enter `yourdomain.com`, then in GoDaddy DNS add the **CNAME / A records Railway shows** for that domain.

Railway is usage-priced (typically a few dollars a month for a small app with a volume). Make sure you have only one replica — SQLite must not be shared between instances.

---

## Option C — GoDaddy VPS or any Linux server with Docker

Use this if your GoDaddy product is a VPS/dedicated server, or you have another Linux box.

1. Point GoDaddy DNS at the server: **A** record `@` → server IPv4, **CNAME** `www` → `yourdomain.com` (remove `AAAA` records). GoDaddy VPS setup usually includes this step.
2. On the server, install Docker, then build and run:

   ```bash
   git clone https://github.com/<your-username>/<repo-name>.git senfluve
   cd senfluve
   docker build -t senfluve .
   docker volume create senfluve-data
   docker run -d --name senfluve --restart unless-stopped \
     -p 127.0.0.1:3000:3000 \
     -v senfluve-data:/data \
     -e SITE_URL=https://yourdomain.com \
     -e ADMIN_EMAIL=you@yourdomain.com \
     -e ADMIN_PASSWORD='choose-a-strong-password' \
     -e TRUST_PROXY=1 \
     senfluve
   ```

3. Put HTTPS in front with Caddy (simplest — it gets a Let's Encrypt certificate automatically). Install Caddy, then `/etc/caddy/Caddyfile`:

   ```caddyfile
   yourdomain.com, www.yourdomain.com {
       reverse_proxy 127.0.0.1:3000
   }
   ```

   Run `sudo systemctl reload caddy`. Open `https://yourdomain.com`.

4. Back up your data by copying the Docker volume (`docker run --rm -v senfluve-data:/data -v "$PWD":/backup busybox tar czf /backup/senfluve-data.tgz -C /data .`).

---

## Running the Docker image locally (to test before deploying)

```powershell
docker build -t senfluve .
docker run --rm -p 3000:3000 -v senfluve-data:/data -e SITE_URL=http://localhost:3000 -e ADMIN_PASSWORD=local-test-1234 senfluve
```

Open <http://localhost:3000> and <http://localhost:3000/admin> (sign in with `admin@senfluve.com` / `local-test-1234`). Cookies are marked `Secure` in production mode, so browser sign-in over plain `http://localhost` may not stick — add `-e NODE_ENV=development` for local container testing.

---

## Resetting or backing up live data

The whole store is one SQLite file: `/data/senfluve.db` (plus `-wal` / `-shm` files beside it while the app runs).

- **Backup (Render paid):** Render dashboard → service → **Shell**, or download via `scp` on a VPS — copy `/data/senfluve.db*` while the app is idle, or simply copy the volume.
- **Reset to demo data:** stop the service, delete the files in the volume, start it again — the app seeds a fresh demo store on first boot. This also re-applies `ADMIN_EMAIL` / `ADMIN_PASSWORD` from the environment.

---

## Post-deploy checklist

- [ ] `https://yourdomain.com` loads with a valid padlock and `http://` redirects to `https://`.
- [ ] `https://yourdomain.com/robots.txt` shows your domain in the `Sitemap:` line.
- [ ] Admin sign-in works at `/admin` with your new credentials; the old `admin1234` is rejected.
- [ ] Place a test order on the storefront and see it appear under **Orders** in the admin panel.
- [ ] The account page does not print demo credentials.
- [ ] Footer shows the demo notice (keep it while the store uses sample data).
