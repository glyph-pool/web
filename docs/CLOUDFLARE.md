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
Browser auth therefore does not depend on API DNS or CORS. The pool API is currently the Bun/Hono
service on the origin VPS behind Cloudflare Tunnel; Worker + Durable Objects is the target migration.
PostgreSQL, the scorer, and the payout signer do not run on the web Worker.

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

| Variable                    | Where                | Notes                                             |
| --------------------------- | -------------------- | ------------------------------------------------- |
| `PUBLIC_API_BASE_URL`       | Build env            | Same origin, `https://pool.glyphq.org`            |
| `API_ORIGIN`                | Worker var           | Private API origin, `https://api.pool.glyphq.org` |
| `PUBLIC_TURNSTILE_SITE_KEY` | Build env            | Public site key                                   |
| `ORIGIN`                    | adapter-node runtime | Public origin, e.g. `https://pool.glyphq.org`     |
| `PORT`, `HOST`              | adapter-node runtime | Defaults `3000`, `0.0.0.0`                        |

No secret belongs in the web build. The Turnstile secret, pool API token, database URL, and R2 keys
live in the `pool`/`infra` deployments.

## Turnstile

- Widget on `/register`, rendered with `PUBLIC_TURNSTILE_SITE_KEY`. Sign-in is username/password only
  so the TUI can authenticate; protect it with edge rate limits.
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

| Match                                                         | Action                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pool.glyphq.org/_app/immutable/*`                            | Cache everything, Edge TTL 1 year, Browser TTL 1 year, immutable |
| `pool.glyphq.org/brand/*`, `/favicon*`                        | Cache everything, Edge TTL 1 month                               |
| `pool.glyphq.org/`                                            | Edge TTL 30s, browser TTL 0 (HTML shell only)                    |
| `/login`, `/register`, `/dashboard*`, `/miners*`, `/payouts*` | Bypass cache; never cache `Set-Cookie`                           |
| `api.pool.glyphq.org/v1/public/*`                             | Edge TTL 30s, stale-while-revalidate 60s, respect origin `Vary`  |
| `api.pool.glyphq.org/api/auth/*`, `/v1/me/*`, `/v1/admin/*`   | Bypass cache                                                     |
| `api.pool.glyphq.org/gpp/v1`                                  | Bypass cache; WebSocket upgrade                                  |
| `api.pool.glyphq.org/healthz`, `/readyz`                      | Edge TTL 15s                                                     |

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
- Request body limits belong at Caddy/Tunnel and the pool; the web has no upload endpoints.

## Tunnel

`infra` runs `cloudflared` with ingress:

- `pool.glyphq.org` → `http://web:3000`
- `api.pool.glyphq.org` → `http://pool:4000`
- optionally `cdn.pool.glyphq.org` → R2/public artifacts

The web container should only be reachable on the compose network. Tunnel handles TLS and inbound
traffic; no host ports are exposed. WebSocket upgrades pass through Tunnel without extra
configuration. Keep `ORIGIN=https://pool.glyphq.org` in production so adapter-node builds correct
redirects and form-action origin checks.

## Cookie domain implications

Production cookies use `Domain=.pool.glyphq.org`, which covers both `pool.glyphq.org` (web) and
`api.pool.glyphq.org` (auth). Consequences:

- Do not use `.glyphq.org`; it would leak the session to unrelated subdomains.
- Do not serve the web from `*.workers.dev` or `*.pages.dev` while the API is on
  `api.pool.glyphq.org`: that is a cross-site context, requiring `SameSite=None; Secure` and
  weakening CSRF posture. Attach the custom domain instead.
- `SameSite=Lax` is sufficient because both hosts are same-site under `pool.glyphq.org`.
- Cloudflare must proxy both hostnames over HTTPS; a `Set-Cookie` on an auth response is never
  cached.
- If the API moves to a different registrable domain, update the cookie domain, CORS allowlist,
  `trustedOrigins`, and `PUBLIC_API_BASE_URL` together.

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

- adapter-node exposes `/` for the Docker healthcheck; there is no web `/healthz` route yet.
- After deploy, check `/`, `/login`, and one authenticated redirect. Verify `Set-Cookie` attributes
  with a real sign-in before enabling cache rules.
- Roll out cache/WAF changes in log mode first; the landing page must not become a cached login
  response.
