# Cloudflare deployment

Status: scaffold. Production web is a Cloudflare Worker built with OpenNext. The Next standalone
Docker image is retained for local Docker Compose and production-mode smoke tests. No deployment
credentials live in this repository.

## Deployment paths

| Path                    | Adapter                       | Runtime             | Use                           |
| ----------------------- | ----------------------------- | ------------------- | ----------------------------- |
| Workers + static assets | `@opennextjs/cloudflare`      | Cloudflare Workers  | Canonical production          |
| Docker + Node           | Next standalone output        | Node 22, port 3000  | Local and VPS fallback        |

The Worker serves the Next app and the same-origin `/api/*` proxy to `API_ORIGIN`. Browser auth
therefore does not depend on API DNS or CORS. The pool API is the Bun/Hono service on the origin
VPS, reached through the Cloudflare Tunnel hostname `api.pool.glyphq.org`. There is no Caddy or
public VPS port in production. PostgreSQL, the scorer, and the payout signer do not run on the web
Worker.

## Build selection

`next.config.ts` emits standalone output only when `NEXT_OUTPUT=standalone`. The OpenNext scripts and the Docker build set it; a regular `bun run build` stays a normal Next build for `bun run start`. OpenNext reads the standalone output, and Docker copies it directly.

```sh
# Local Next build, .next (next start)
bun run build

# OpenNext adapter, .next/standalone then .open-next/worker.js and assets
bun run build:cloudflare

# Local Worker preview after the adapter build
bunx wrangler dev

# Deploy (builds again, then deploys)
bun run deploy:cloudflare
```

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` is inlined at build time. Set it in the build environment (CI or a
local shell), not only in the Workers runtime. `API_ORIGIN` is a runtime Worker variable.

## Workers

`wrangler.jsonc` is the source of truth:

- `main: ".open-next/worker.js"`
- `assets.directory: ".open-next/assets"` with binding `ASSETS`
- `compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"]`
- a `WORKER_SELF_REFERENCE` service binding for cache revalidation
- pinned `compatibility_date`; bump deliberately and rebuild
- observability enabled; no secrets or routes committed beyond the product hostname

Commands:

```sh
bun run build:cloudflare
bunx wrangler deploy
bunx wrangler dev          # local Worker runtime
bunx wrangler tail         # live logs after deploy
```

Custom domain: `pool.glyphq.org` is attached to the Worker through the `routes` entry. Use a custom
domain rather than `*.workers.dev` so cookies and CORS stay on the product domain.

### Caching

OpenNext's default incremental cache is used. Add Cloudflare R2 for shared ISR caching if a future
route needs it, then add the `NEXT_INC_CACHE_R2_BUCKET` binding and the R2 override in
`open-next.config.ts`. The current app has static marketing pages and dynamic authenticated pages,
so no R2 bucket is required.

Create these at the zone level. The origin also sets headers; edge rules must not override a
`private`/`no-store` origin response.

| Match                                                           | Action                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pool.glyphq.org/_next/static/*`                                | Cache everything, Edge TTL 1 year, Browser TTL 1 year, immutable |
| `pool.glyphq.org/brand/*`, `/models/*`, `/favicon*`             | Cache everything, Edge TTL 1 month                               |
| `pool.glyphq.org/`                                              | Edge TTL 30s, browser TTL 0 (HTML shell only)                    |
| `/login`, `/register`, `/dashboard*`, `/rigs*`, `/payouts*`, `/settings*`, `/ops*` | Bypass cache; never cache `Set-Cookie` |
| `api.pool.glyphq.org/v1/public/*`                               | Edge TTL 30s, stale-while-revalidate 60s, respect origin `Vary`  |
| `pool.glyphq.org/api/auth/*`, `/api/v1/me/*`, `/api/v1/admin/*` | Bypass cache                                                     |
| `api.pool.glyphq.org/api/auth/*`, `/v1/me/*`, `/v1/admin/*`     | Bypass cache (direct API clients)                                |
| `api.pool.glyphq.org/gpp/v1`                                    | Bypass cache; WebSocket upgrade                                  |
| `api.pool.glyphq.org/healthz`                                   | Edge TTL 15s (liveness)                                          |
| `api.pool.glyphq.org/readyz`                                    | Bypass cache; dependency readiness                               |

Do not cache responses with `Set-Cookie`, `Authorization`, or a cookie-varying `Vary`. Cloudflare
does not cache WebSocket frames; only the upgrade path matters.

## Environment

| Variable                         | Where                | Notes                                                     |
| -------------------------------- | -------------------- | --------------------------------------------------------- |
| `API_ORIGIN`                     | Worker var           | Origin-only Tunnel hostname, `https://api.pool.glyphq.org` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build env            | Public site key, inlined into the bundle                   |
| `PORT`, `HOSTNAME`               | Docker runtime       | Defaults `3000`, `0.0.0.0`                                 |

Browser auth is same-origin `/api/*`. The Worker maps `/api/auth/*` to the pool unchanged and
`/api/v1/*` to `/v1/*`. There is no public API base URL to configure.

No secret belongs in the web build. The Turnstile secret, pool API token, database URL, and R2 keys
live in the `pool` and `infra` deployments.

## Turnstile

- Widget on `/register`, rendered with `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Sign-in is username/password
  only so the TUI can authenticate; protect it with edge rate limits.
- The site key and the pool's `TURNSTILE_SECRET_KEY` are a pair from one widget. They must be set and
  rotated together; a site key without its matching secret fails closed.
- The registration token is sent as `x-captcha-response`; the pool verifies it with
  `TURNSTILE_SECRET_KEY`.
- Allowed origins for the widget: `pool.glyphq.org` and `localhost` for development.
- CSP must include `https://challenges.cloudflare.com` in `script-src`, `frame-src`, and
  `connect-src`; the widget also needs inline styles and scripts as documented by Cloudflare, so use
  nonces rather than broad `unsafe-inline` where possible.
- If Turnstile is degraded, sign-up fails closed with a retry message. Sign-in is unaffected. There
  is no bypass flag in the web build.

## WAF and rate limits

- Enable the Cloudflare managed ruleset and a basic bot-fight mode for the web host.
- Rate limit `POST /api/auth/sign-in/username` and `/sign-up/email` at roughly 10 requests/minute per
  IP with a short block; pair with Turnstile, never rely on either alone.
- Rate limit `/api/auth/get-session` more loosely (e.g. 120/minute/IP) to protect the pool during
  redirect storms.
- Rate limit `/v1/public/*` per IP to absorb scrapers; cache hits should not count against the pool.
- Protect `/v1/admin/*` with an allowlist and WAF rule in addition to auth.
- Do not put a rate limit in front of the WebSocket data path that drops long-lived connections; the
  pool enforces miner-level credit and share limits.
- Request body limits belong at the Worker proxy, the Tunnel, and the pool; the web has no upload
  endpoints.

## Tunnel

The production Tunnel is origin-only and belongs to the VPS API. The web is a Worker, not a Tunnel
origin:

- `api.pool.glyphq.org` to `http://127.0.0.1:4000` (pool API and miner WebSocket; Worker
  `API_ORIGIN`)
- `scorer-origin.pool.internal` to `http://127.0.0.1:4100` (private, Access; not deployed yet)
- `grafana.pool.internal` to `http://127.0.0.1:3001` (private, Access)

There is no `pool.glyphq.org` ingress rule in production and no Caddy on the VPS. Miner and TUI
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
- Attach the custom domain; do not serve the web from `*.workers.dev` or `*.pages.dev` while auth and
  the API live on the product zone.
- Cloudflare must proxy both hostnames over HTTPS; a `Set-Cookie` on an auth response is never
  cached.
- If the API moves to a different registrable domain, update `API_ORIGIN`, the pool's
  `trustedOrigins`, and the Worker route mapping together.
- The pool trusts only `cf-connecting-ip` for rate limiting unless `TRUSTED_PROXY_CIDRS` names
  another appending proxy. Do not expose the origin outside Cloudflare.

## Docker and VPS fallback

The Dockerfile builds with Bun and runs the Next standalone server on Node 22 as a non-root user.

```sh
docker build -t glyph-pool-web \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY= \
  .
docker run --rm -p 3000:3000 \
  -e API_ORIGIN=http://host.docker.internal:4000 \
  glyph-pool-web
```

The image exposes `/` for the compose healthcheck. A VPS deployment needs a reverse proxy for TLS,
`API_ORIGIN` set to the pool API, and the same host-only cookie topology. Do not expose the pool API
origin to the public internet.

## R2

- Buckets: releases, database backups, task artifacts. The pool writes them; the web only links.
- Serve public artifacts through a custom domain with immutable caching. Use signed URLs for private
  objects; never expose R2 access keys to the browser.
- Task artifacts are content-addressed; links include the hash and are safe to cache forever when
  the object is immutable.
- The web has no R2 binding or credentials. If a future route needs an R2 binding, it must be a
  read-only binding scoped to the artifact bucket and documented here first.

## Health and rollout

- The Docker image exposes `/` for the healthcheck. OpenNext does not add a web `/healthz` route.
- The pool's `/healthz` is liveness only. `/readyz` is documented as a target but is not implemented;
  do not gate a deploy or cache rule on it yet.
- After deploy, check `/`, `/login`, one same-origin `/api/*` call, and one authenticated redirect.
  Verify `Set-Cookie` attributes with a real sign-in before enabling cache rules.
- Roll out cache and WAF changes in log mode first; the landing page must not become a cached login
  response.
