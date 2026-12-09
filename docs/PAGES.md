# Pages

Status: the local auth vertical slice is implemented. `/`, `/login`, `/register`, and `/dashboard`
are real routes; the remaining routes below are documented intentions, not placeholder pages. Do
not add half-rendered routes that imply working mining or accounting.

## Route map

| Route        | State                      | Rendering                 | Data source                            | Auth     |
| ------------ | -------------------------- | ------------------------- | -------------------------------------- | -------- |
| `/`          | Implemented static landing | Prerendered at build      | None                                   | Public   |
| `/login`     | Implemented                | Client form               | Pool API `/api/auth/*`                 | Public   |
| `/register`  | Implemented                | Client form               | Pool API `/api/auth/*`                 | Public   |
| `/dashboard` | Implemented                | SSR guard + client island | Pool API `/api/auth/get-session`       | Required |
| `/miners`    | Planned                    | SSR                       | Pool API `/v1/me/miners`               | Required |
| `/payouts`   | Planned                    | SSR                       | Pool API `/v1/me/payouts`              | Required |
| `/protocol`  | Planned static spec page   | Prerendered               | Protocol repository                    | Public   |
| `/status`    | Planned                    | SSR with short cache      | Pool API `/v1/public/pool`, `/healthz` | Public   |

Route paths are stable. The pool API owns the response schemas; the web must not invent fields.

## `/`

The public landing page. It states the product, links the repositories, explains the
protocol/scoring/provider boundaries, and shows an **early access** status label. It must not show
hashrate, miner counts, balances, uptime, or any live-looking number.

Implemented in:

- `src/routes/+page.svelte`
- `src/routes/+layout.svelte`
- `src/app.css`

## `/login`

Purpose: username/password sign-in for the web session.

- Implemented in `src/routes/login/+page.svelte`.
- Form fields: `username`, `password`, and the Turnstile widget when a site key is configured.
- Client: better-auth `signIn.username({ username, password })`; the username is normalized to
  lowercase before submission.
- Turnstile: the widget renders only with a non-empty `PUBLIC_TURNSTILE_SITE_KEY`; the token is
  passed in the `x-captcha-response` header and reset after a failed submit.
- Success: redirect to a validated `redirectTo`, defaulting to `/dashboard`.
- Failure: one generic message for unknown user, wrong password, and captcha failure; network and
  rate-limit failures get distinct copy.
- No password reset in the first surface; the provider identity and pool login are separate.

Must not prefill credentials, log passwords, or render a fake session.

## `/register`

Purpose: create a pool account with a username and password.

- Implemented in `src/routes/register/+page.svelte`.
- Form fields: `username`, `password`, `confirm password`, and the Turnstile widget when a site key
  is configured.
- Client: better-auth `signUp.email` with `username`, `displayUsername`, `name`, `password`, and a
  synthetic email `<username>@id.glyph-pool.invalid`. The synthetic address is never sent mail;
  `.invalid` is reserved by RFC 2606.
- The pool enforces username uniqueness and normalization; the web validates length and allowed
  characters immediately and otherwise shows the returned error.
- Turnstile is optional and forwarded the same way as `/login`.
- Success: the pool's sign-up `autoSignIn` sets the session cookie. With Turnstile enabled the
  page confirms that session instead of replaying the consumed single-use token; without Turnstile
  it also performs an explicit username sign-in. It redirects to `/dashboard` only once a session
  exists.

Document the synthetic email caveat in the UI copy and in [AUTH.md](AUTH.md). Do not ask for an
email address.

## `/dashboard`

Purpose: the miner's landing view after sign-in.

- Implemented in `src/routes/dashboard/+page.server.ts` and `+page.svelte`.
- Server load requires a session; unauthenticated requests redirect to
  `/login?redirectTo=%2Fdashboard`. A pool API outage renders an explicit error, not a redirect.
- Sources: only the pool API `/api/auth/get-session`. No database access.
- Shows the authenticated username, session state, and a working sign-out action.
- Empty state: mining, shares, balances, and epoch data are not implemented in this slice, so the
  page says the pool is not connected. It never synthesizes rows or zero-value charts.
- Panels for miner sessions, epoch phase, shares, and balances arrive with later slices.

## `/miners`

- Requires a session.
- Lists the account's miners: name, identity, connection state, last seen, current assignment,
  reported hashrate, accepted/rejected share totals for the epoch.
- Miner detail is a later route (`/miners/[id]`); not in this scaffold.
- Actions such as rotating a miner token are documented in the pool API; no UI is implemented yet.

## `/payouts`

- Requires a session.
- Shows payable balance, pending credit, payout history with transaction IDs and explorer links,
  and the ledger entries that produced each payout.
- Read-only. The web never signs, submits, or stores a wallet key.
- Values come from the pool ledger API, not from the provider directly.

## `/protocol`

- Public, static, prerendered from content in this repository.
- Summarizes GPP/1: envelope, handshake, auth, version/capability negotiation, epoch/job push,
  share submit and idempotency, verdicts, difficulty, hashrate, credit, resume, error codes.
- Links to the canonical spec, JSON Schema, and fixtures in `glyph-pool/protocol`; never copies
  generated artifacts into the web build.
- Does not include a sample WebSocket endpoint that looks live.

## `/status`

- Public; reads pool API `/v1/public/pool`, `/healthz`, and `/readyz` with a short TTL and
  `s-maxage` for the edge.
- Shows pool API availability, provider connectivity state, scorer availability, database/cache
  reachability, current epoch, and last update time, exactly as the pool reports them.
- If the pool is unreachable, render an explicit "status unavailable" state. Do not fall back to
  the Glyph network API or invent component states.

## Shared shell

All routes use `src/routes/+layout.svelte`: header, repository links, session-aware account
navigation, scaffold label, footer. The layout imports `src/app.css` once. The account navigation
shows sign in/register when signed out and dashboard/sign out when signed in; it is a convenience,
not a guard. Dashboard access is still enforced server-side.

## Error routes

- `src/routes/+error.svelte` is not scaffolded yet. When added, it must show the status code and a
  plain message, with a link home; no stack traces and no API payload dumps.
- `404` and `500` rendering come from SvelteKit defaults until then.
