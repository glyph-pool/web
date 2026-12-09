# Cloudflare deployment

Status: scaffold. Production web is a Cloudflare Worker. The adapter-node build is retained for
local Docker Compose and production-mode smoke tests only; no deployment credentials live in this
repository.

## Deployment paths

| Path                    | Adapter                        | Runtime                         | Use                                             |
| ----------------------- | ------------------------------ | ------------------------------- | ----------------------------------------------- |
| Workers + static assets | `@sveltejs/adapter-cloudflare` | Cloudflare Workers              | Canonical production                            |
| Docker + Node           | `@sveltejs/adapter-node`       | Bun, port 3000, `infra` compose | Local and smoke-test fallback                   |
| Pages                   | `@sveltejs/adapter-cloudflare` | Pages Functions                 | Optional; verify adapter output before adopting |

The web Worker serves the SvelteKit front end and a same-origin `/api/*` proxy to `API_ORIGIN`.
Browser auth therefore does not depend on API DNS or CORS. The pool API is the Bun/Hono service on
the origin VPS, reached only through the Cloudflare Tunnel hostname `api.pool.glyphq.org`; there is
no Caddy or public VPS port in production. PostgreSQL, the scorer, and the payout signer do not run
on the web Worker.

## Build selection

`src/svelte.config.js` selects the adapter at build time:

```sh
# Default: adapter-cloudflare, output in .svelte-kit/cloudflare/
bun run build

# Local Docker / Node smoke test, output in build/
bun run build:node
```

`build` sets `ADAPTER=cloudflare`, which imports `@sveltejs/adapter-cloudflare` and emits
`.svelte-kit/cloudflare/_worker.js` plus static assets. `build:node` selects adapter-node for the
local Docker image. `PUBLIC_*` variables are inlined at build
time; set them in the build environment (CI or local shell), not only in the Workers runtime.

## Workers

`wrangler.jsonc` is the source of truth:

- `main: ".svelte-kit/cloudflare/_worker.js"`
- `assets.directory: ".svelte-kit/cloudflare"` with binding `ASSETS`
- `compatibility_flags: ["nodejs_compat"]` — required by the SvelteKit server output
- pinned `compatibility_date`; bump deliberately and rebuild
- observability enabled; no secrets or routes committed

Commands:

```sh
bun run build:cloudflare
bunx wrangler deploy
bunx wrangler dev          # local Worker runtime
bunx wrangler tail         # live logs after deploy
```

Custom domain: attach `pool.glyphq.org` to the Worker (dashboard or a `routes` entry added at deploy
time). Use a custom domain rather than `*.workers.dev` so cookies and CORS stay on the product
domain.

### Pages (optional)

The same adapter output can be uploaded as a Pages project:

```sh
bun run build:cloudflare
bunx wrangler pages deploy .svelte-kit/cloudflare --project-name glyph-pool-web
```

Confirm that the generated `_worker.js` and `_headers` are placed where the current adapter version
expects them; adapter-cloudflare's Pages and Workers output paths have changed across versions.
Workers with static assets is the supported path in this scaffold.

## Environment

| Variable                    | Where                | Notes                                                      |
| --------------------------- | -------------------- | ---------------------------------------------------------- |
| `API_ORIGIN`                | Worker var           | Origin-only Tunnel hostname, `https://api.pool.glyphq.org` |
| `PUBLIC_TURNSTILE_SITE_KEY` | Build env            | Public site key                                            |
| `ORIGIN`                    | adapter-node runtime | Public origin, e.g. `https://pool.glyphq.org`              |
| `PORT`, `HOST`              | adapter-node runtime | Defaults `3000`, `0.0.0.0`                                 |

Browser auth is same-origin `/api/*`. The Worker maps `/api/auth/*` to the pool unchanged and
`/api/v1/*` to `/v1/*`. There is no public API base URL to configure.

No secret belongs in the web build. The Turnstile secret, pool API token, database URL, and R2 keys
live in the `pool`/`infra` deployments.

## Turnstile

- Widget on `/register`, rendered with `PUBLIC_TURNSTILE_SITE_KEY`. Sign-in is username/password only
  so the TUI can authenticate; protect it with edge rate limits.
- `PUBLIC_TURNSTILE_SITE_KEY` (site key) and the pool's `TURNSTILE_SECRET_KEY` are a pair from one
  widget. They must be set and rotated together; a site key without its matching secret fails closed.
- The registration token is sent as `x-captcha-response`; the pool verifies it with
  `TURNSTILE_SECRET_KEY`.
- Allowed origins for the widget: `pool.glyphq.org` (and `localhost` for development).
- CSP must include `https://challenges.cloudflare.com` in `script-src`, `frame-src`, and
  `connect-src`; the widget also needs inline styles/scripts as documented by Cloudflare, so use
  nonces rather than broad `unsafe-inline` where possible.
- If Turnstile is degraded, sign-up fails closed with a retry message. Sign-in is unaffected. There
  is no bypass flag in the web build.

## Cache rules

Create these at the zone level. The origin also sets headers; edge rules must not override a
`private`/`no-store` origin response.

| Match                                                           | Action                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pool.glyphq.org/_app/immutable/*`                              | Cache everything, Edge TTL 1 year, Browser TTL 1 year, immutable |
| `pool.glyphq.org/brand/*`, `/favicon*`                          | Cache everything, Edge TTL 1 month                               |
| `pool.glyphq.org/`                                              | Edge TTL 30s, browser TTL 0 (HTML shell only)                    |
| `/login`, `/register`, `/dashboard*`, `/miners*`, `/payouts*`   | Bypass cache; never cache `Set-Cookie`                           |
| `api.pool.glyphq.org/v1/public/*`                               | Edge TTL 30s, stale-while-revalidate 60s, respect origin `Vary`  |
| `pool.glyphq.org/api/auth/*`, `/api/v1/me/*`, `/api/v1/admin/*` | Bypass cache                                                     |
| `api.pool.glyphq.org/api/auth/*`, `/v1/me/*`, `/v1/admin/*`     | Bypass cache (direct API clients)                                |
| `api.pool.glyphq.org/gpp/v1`                                    | Bypass cache; WebSocket upgrade                                  |
| `api.pool.glyphq.org/healthz`                                   | Edge TTL 15s (liveness)                                          |
| `api.pool.glyphq.org/readyz`                                    | Bypass cache; dependency readiness                               |

Do not cache responses with `Set-Cookie`, `Authorization`, or a cookie-varying `Vary`. Cloudflare
does not cache WebSocket frames; only the upgrade path matters.

## WAF and rate limits

- Enable the Cloudflare managed ruleset and a basic bot-fight mode for the web host.
- Rate limit `POST /api/auth/sign-in/username` and `/sign-up/email` at roughly 10 requests/minute
  per IP with a short block; pair with Turnstile, never rely on either alone.
- Rate limit `/api/auth/get-session` more loosely (e.g. 120/minute/IP) to protect the pool during
  redirect storms.
- Rate limit `/v1/public/*` per IP to absorb scrapers; cache hits should not count against the pool.
- Protect `/v1/admin/*` with an allowlist/WAF rule in addition to auth.
- Do not put a rate limit in front of the WebSocket data path that drops long-lived connections;
  the pool enforces miner-level credit and share limits.
- Request body limits belong at the web Worker proxy, the Tunnel, and the pool; the web has no
  upload endpoints.

## Tunnel

The production Tunnel is origin-only and belongs to the VPS API. The web is a Worker, not a Tunnel
origin:

- `api.pool.glyphq.org` → `http://127.0.0.1:4000` (pool API and miner WebSocket; Worker `API_ORIGIN`)
- `scorer-origin.pool.internal` → `http://127.0.0.1:4100` (private, Access; not deployed yet)
- `grafana.pool.internal` → `http://127.0.0.1:3001` (private, Access)

There is no `pool.glyphq.org → web` ingress rule in production and no Caddy on the VPS. Miner and TUI
WebSocket clients connect to `wss://api.pool.glyphq.org/gpp/v1` directly through the Tunnel; the
Worker does not proxy WebSocket upgrades. The local compose `tunnel` profile that fronts Caddy is
development-only and must not be used for production. Keep `API_ORIGIN=https://api.pool.glyphq.org`
on the Worker.

## Cookie topology

Canonical production keeps the session cookie **host-only for the web origin**. The browser never
calls the API hostname; it uses the same-origin `/api/*` proxy, so there is no cross-origin cookie
dependency and no cookie domain to configure.

- `COOKIE_DOMAIN` is empty by default. If an operator deliberately shares sessions with the API
  host, the pool accepts only the exact `.pool.glyphq.org` value. Never use `.glyphq.org`.
- Attach the custom domain; do not serve the web from `*.workers.dev` or `*.pages.dev` while auth
  and the API live on the product zone.
- Cloudflare must proxy both hostnames over HTTPS; a `Set-Cookie` on an auth response is never
  cached.
- If the API moves to a different registrable domain, update `API_ORIGIN`, the pool's
  `trustedOrigins`, and the Worker route mapping together.
- The pool trusts only `cf-connecting-ip` for rate limiting unless `TRUSTED_PROXY_CIDRS` names
  another appending proxy. Do not expose the origin outside Cloudflare/Tunnel.

## R2

- Buckets: releases, database backups, task artifacts. The pool writes them; the web only links.
- Serve public artifacts through a custom domain with immutable caching. Use signed URLs for private
  objects; never expose R2 access keys to the browser.
- Task artifacts are content-addressed; links include the hash and are safe to cache forever when
  the object is immutable.
- The web has no R2 binding or credentials, including in the Workers build. If a future route needs
  an R2 binding, it must be a read-only binding scoped to the artifact bucket and documented here
  first.

## Health and rollout

- adapter-node exposes `/` for the local Docker healthcheck; there is no web `/healthz` route yet.
  The production Worker custom domain is checked with `/`.
- The pool's `/healthz` is liveness only. `/readyz` (Postgres, migration journal, Redis) is
  documented as a target but is not implemented; do not gate a deploy or cache rule on it yet.
- After deploy, check `/`, `/login`, one same-origin `/api/*` call, and one authenticated redirect.
  Verify `Set-Cookie` attributes with a real sign-in before enabling cache rules.
- Roll out cache/WAF changes in log mode first; the landing page must not become a cached login
  response.
