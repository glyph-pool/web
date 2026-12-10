# Data and API access

Status: implemented for auth and app shells. This document fixes where data comes from and what the
web is allowed to know.

## Hard rules

1. Browser calls go to same-origin `/api/*`; the Next route handler proxies them to the pool API at
   `API_ORIGIN` (`https://api.pool.glyphq.org`). Auth paths stay `/api/auth/*`; resource paths are
   unwrapped, so `/api/v1/*` reaches the pool as `/v1/*`. Server components call `API_ORIGIN`
   directly. The web never connects to PostgreSQL, Redis, the scorer, the mining provider, or a
   Qubic node.
2. Read-only Qubic network data arrives through the pool API. The web does not call `GLYPH_API_URL`
   directly and has no Glyph API URL in its environment.
3. No wallet keys, seed phrases, provider tokens, Turnstile secrets, database URLs, or R2
   credentials exist in this repository or in browser bundles. The only public secrets-adjacent
   value is the Turnstile **site** key, which is designed to be public.
4. Authenticated loads use the server session guard in `src/lib/session.ts`. Browser `fetch` is
   limited to the same-origin `/api/*` proxy. The pool issues `Set-Cookie`; the proxy forwards it
   unchanged and the browser keeps it HttpOnly.
5. Mutations go through better-auth client calls or the proxy so the cookie stays HttpOnly; the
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
| `GET`  | `/v1/me/miners`              | `/dashboard`, `/rigs`   | Session              | `no-store`            |
| `GET`  | `/v1/me/shares`              | `/dashboard`            | Session              | `no-store`            |
| `GET`  | `/v1/me/credits`             | `/dashboard`            | Session              | `no-store`            |
| `GET`  | `/v1/me/payouts`             | `/payouts`              | Session              | `no-store`            |
| `POST` | `/api/auth/sign-in/username` | `/login`                | Public, rate-limited | `no-store`            |
| `POST` | `/api/auth/sign-up/email`    | `/register`             | Public + Turnstile   | `no-store`            |
| `POST` | `/api/auth/sign-out`         | header and app menu     | Session              | `no-store`            |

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

## Server component pattern

```ts
import { requirePoolSession } from "@/lib/session";

export default async function Page() {
  const session = await requirePoolSession("/dashboard");
  const response = await fetch(`${process.env.API_ORIGIN}/v1/me`, {
    headers: { cookie: (await cookies()).toString(), accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  // map 401, 403, 404, 429, 5xx to the page's own state
}
```

Rules for the implementation:

- Always pass the incoming `cookie` header to the pool API. Do not reconstruct a session token.
- Always set an `AbortSignal.timeout` of at most 5 seconds.
- Do not fetch authenticated data in a client component. Use a server component or a route handler.
- Mark authenticated routes `dynamic = "force-dynamic"` when the session must be read on every
  request. The app layout already does this.
- Set `cache-control` explicitly where a route handler owns the response. Authenticated responses
  are `private, no-store`; public responses opt into edge caching.
- Public response caching at the edge is a Cloudflare cache rule plus the origin header; the web
  must not hold a process-local cache of user data.
- Do not proxy WebSocket traffic. Miners and the TUI connect to `wss://api.pool.glyphq.org/gpp/v1`
  directly.

## Public stats caching

- `/v1/public/status` is read by the shell status component. Public stats and epochs are the only
  cacheable pool responses. `/healthz` uses a separate 15s rule; `/readyz` gets the same rule when
  it is implemented.
- Target TTLs: public pool data 30s at the edge with 60s stale-while-revalidate; health checks 15s.
- Responses must not vary by cookie. If the pool returns `Vary: Cookie`, the web treats the response
  as uncacheable.
- The landing page performs no request except the optional status poll. When live stats are added,
  render last updated time and a stale indicator from the response timestamp; never show a cached
  value as if it were current.

## Session guards

- The `(app)` layout calls `requirePoolSession()` and redirects to `/login?redirectTo=…` without a
  session.
- Feature pages may call `requirePoolSession()` again with their own path for a precise redirect.
- The web never decodes the cookie. Client-side hiding of links is presentation only.
- On `403` for a resource owned by another account, return 404 to avoid enumeration.

## No provider or chain access

The provider base URL, provider tenant ID, provider token, and provider-specific paths never appear
in web code or env. The web does not submit solutions, claim identities, or read provider balances
directly. Payout display reads the pool ledger and payout API only. Explorer links are plain URLs; no
signing library is included.

## Environment

| Variable                         | Scope  | Purpose                                       |
| -------------------------------- | ------ | --------------------------------------------- |
| `API_ORIGIN`                     | Server | Private pool API origin for the `/api/*` proxy |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build  | Turnstile widget site key                     |

`NEXT_PUBLIC_` values are compiled into the client bundle. Never put a secret behind that prefix.
