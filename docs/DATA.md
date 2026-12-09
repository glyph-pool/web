# Data and API access

Status: scaffold. No data loader is implemented yet. This document fixes where data comes from and
what the web is allowed to know.

## Hard rules

1. Browser calls go to same-origin `/api/*`; the SvelteKit Worker proxies them to the pool API at
   `API_ORIGIN` (`https://api.pool.glyphq.org`). Auth paths stay `/api/auth/*`; resource paths are
   unwrapped, so `/api/v1/*` reaches the pool as `/v1/*`. Server loads call `API_ORIGIN` directly. The web
   never connects to PostgreSQL, Redis, the scorer, the mining provider, or a Qubic node.
2. Read-only Qubic network data arrives through the pool API. The web does not call
   `GLYPH_API_URL` directly and has no Glyph API URL in its environment.
3. No wallet keys, seed phrases, provider tokens, Turnstile secrets, database URLs, or R2
   credentials exist in this repository or in browser bundles. The only public secrets-adjacent
   value is the Turnstile **site** key, which is designed to be public.
4. Loads that require a session use the app layout server load; browser `fetch` is limited to the
   same-origin `/api/*` proxy. The pool issues `Set-Cookie`; the proxy forwards it
   unchanged and the browser keeps it HttpOnly.
5. Mutations go through SvelteKit form actions or POST handlers so the cookie stays HttpOnly; the
   browser never reads a session token.

## Endpoints consumed

The pool owns these contracts (see the pool repository `docs/API.md`). The web must accept the
schemas as returned and fail closed on unknown shapes rather than guessing fields.

| Method | Path                         | Used by                 | Auth                 | Cache                 |
| ------ | ---------------------------- | ----------------------- | -------------------- | --------------------- |
| `GET`  | `/v1/public/status`          | app + marketing shells  | Public               | `no-store`            |
| `GET`  | `/v1/public/stats`           | `/dashboard`            | Public               | `s-maxage=30`, SWR 60 |
| `GET`  | `/v1/public/epochs`          | `/dashboard`            | Public               | `s-maxage=30`, SWR 60 |
| `GET`  | `/v1/public/leaderboard`     | `/dashboard`            | Public               | `s-maxage=30`, SWR 60 |
| `GET`  | `/healthz`                   | `/status`               | Public               | `s-maxage=15`         |
| `GET`  | `/readyz`                    | `/status` (planned)     | Public               | `s-maxage=15`         |
| `GET`  | `/api/auth/get-session`      | session guard           | Session cookie       | `no-store`            |
| `GET`  | `/v1/me`                     | `/dashboard`            | Session              | `no-store`            |
| `GET`  | `/v1/me/miners`              | `/dashboard`, `/miners` | Session              | `no-store`            |
| `GET`  | `/v1/me/shares`              | `/dashboard`            | Session              | `no-store`            |
| `GET`  | `/v1/me/credits`             | `/dashboard`            | Session              | `no-store`            |
| `GET`  | `/v1/me/payouts`             | `/payouts`              | Session              | `no-store`            |
| `POST` | `/api/auth/sign-in/username` | `/login`                | Public, rate-limited | `no-store`            |
| `POST` | `/api/auth/sign-up/email`    | `/register`             | Public + Turnstile   | `no-store`            |
| `POST` | `/api/auth/sign-out`         | dashboard shell         | Session              | `no-store`            |

Errors use `application/problem+json` with `type`, `title`, `status`, `detail`, `code`. The web maps
`code` to UI copy; it never displays `detail` verbatim. A `401` from an authenticated endpoint
redirects to `/login`; `403` renders an access message; `404` renders not-found; `429` shows a
retry-after message; `5xx` shows an unavailable state with a request ID when provided.

List endpoints are cursor-paginated with a `data` array and a `page` object:

```json
{ "data": [], "page": { "nextCursor": null, "hasMore": false } }
```

The first request omits `cursor`; the next request passes the previous `nextCursor` and the same
`limit`. The web must not compute offsets or fetch all pages at once.

## Server load pattern

```ts
// src/routes/dashboard/+page.server.ts (planned)
import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, setHeaders }) => {
  const cookie = request.headers.get('cookie') ?? '';
  const response = await fetch(`${env.API_ORIGIN}/v1/me`, {
    headers: { cookie, accept: 'application/json' },
    signal: AbortSignal.timeout(5_000),
  });

  if (response.status === 401) redirect(303, '/login?redirectTo=/dashboard');
  if (!response.ok) error(response.status === 404 ? 404 : 503, 'Pool API unavailable');

  setHeaders({ 'cache-control': 'private, no-store' });
  return { account: await response.json() };
};
```

Rules for the implementation:

- Always pass the incoming `cookie` header to the pool API. Do not reconstruct a session token.
- Always set an `AbortSignal.timeout` of at most 5 seconds.
- Never fetch from `+layout.ts` on the server for authenticated data; use `+layout.server.ts` or the
  page's server load so cookies are available.
- Set `cache-control` explicitly. Authenticated responses are `private, no-store`; public responses
  opt into edge caching.
- Public response caching at the edge is a Cloudflare cache rule plus the origin header; the web
  must not hold a process-local cache of user data.
- Do not proxy WebSocket traffic. Miners and the TUI connect to `wss://api.pool.glyphq.org/gpp/v1`
  directly.

## Public stats caching

- `/v1/public/status` is read by the shell status component. Public stats/epochs are the only cacheable pool
  responses. `/healthz` uses a separate 15s rule; `/readyz` gets the same rule when it is
  implemented (it is not implemented today).
- Target TTLs: public pool data 30s at the edge with 60s stale-while-revalidate; health checks 15s.
- Responses must not vary by cookie. If the pool returns `Vary: Cookie`, the web treats the
  response as uncacheable.
- The landing page in this scaffold performs no request. When live stats are added, render last
  updated time and a stale indicator from the response timestamp; never show a cached value as if
  it were current.

## Session guards

- `src/routes/dashboard`, `/miners`, and `/payouts` each require a session in their server load.
- `src/lib/auth/guard.ts` forwards the cookie to `API_ORIGIN/api/auth/get-session`, returns the
  session, or redirects to `/login`. The web never decodes the cookie.
- Client-side hiding of links is presentation only; server loads enforce access.
- On `403` for a resource owned by another account, return 404 to avoid enumeration.

## No provider or chain access

- The provider base URL, provider tenant ID, provider token, and provider-specific paths never
  appear in web code or env.
- The web does not submit solutions, claim identities, or read provider balances directly.
- Payout display reads the pool ledger/payout API only. Explorer links are plain URLs; no signing
  library is included.

## Environment

| Variable                    | Scope  | Purpose                                               |
| --------------------------- | ------ | ----------------------------------------------------- |
| `API_ORIGIN`                | Server | Private pool API origin behind the `/api/*` proxy     |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public | Turnstile widget site key                             |
| `ORIGIN`                    | Server | Adapter-node origin for redirects/CSRF                |
| `PORT`, `HOST`              | Server | Adapter-node listen address (defaults 3000 / 0.0.0.0) |

`PUBLIC_` values are compiled into the client bundle. Never put a secret behind that prefix.
