# Pages

Status: scaffold. Only `/` exists. Every other route below is a documented intention, not a
placeholder page. Do not add half-rendered routes that imply working auth, mining, or accounting.

## Route map

| Route        | State                      | Rendering                   | Data source                                       | Auth     |
| ------------ | -------------------------- | --------------------------- | ------------------------------------------------- | -------- |
| `/`          | Implemented static landing | Prerendered at build        | None                                              | Public   |
| `/login`     | Planned                    | Client form + server action | Pool API `/api/auth/*`                            | Public   |
| `/register`  | Planned                    | Client form + server action | Pool API `/api/auth/*`                            | Public   |
| `/dashboard` | Planned                    | SSR with client islands     | Pool API `/v1/me`, `/v1/public/*`                 | Required |
| `/miners`    | Planned                    | SSR                         | Pool API `/v1/me/miners`                          | Required |
| `/payouts`   | Planned                    | SSR                         | Pool API `/v1/me/payouts`                         | Required |
| `/protocol`  | Planned static spec page   | Prerendered                 | Protocol repository                               | Public   |
| `/status`    | Planned                    | SSR with short cache        | Pool API `/v1/public/pool`, `/healthz`, `/readyz` | Public   |

Route paths are stable. The pool API owns the response schemas; the web must not invent fields.

## `/`

The only page that ships in the scaffold. It states the product, links the repositories, explains
the protocol/scoring/provider boundaries, and shows a **scaffold** status label. It must not show
hashrate, miner counts, balances, uptime, or any live-looking number.

Implemented in:

- `src/routes/+page.svelte`
- `src/routes/+layout.svelte`
- `src/app.css`

## `/login`

Purpose: username/password sign-in for the web session.

- Form fields: `username`, `password`, Turnstile token.
- Client: better-auth `signIn.username({ username, password })`.
- Turnstile: render the widget with `PUBLIC_TURNSTILE_SITE_KEY`; pass the token in the
  `x-captcha-response` header on the sign-in request. The pool verifies it with the secret.
- Success: redirect to `/dashboard` (or a validated `redirectTo`).
- Failure: one generic message for unknown user, wrong password, and captcha failure.
- No password reset in the first surface; the provider identity and pool login are separate.

Must not prefill credentials, log passwords, or render a fake session.

## `/register`

Purpose: create a pool account with a username and password.

- Form fields: `username`, `password`, `confirm password`, Turnstile token.
- Client: better-auth `signUp.email` with `username`, `name`, `password`, and a synthetic email
  `<username>@id.glyph-pool.invalid`. The synthetic address is never sent mail; `.invalid` is
  reserved by RFC 2606.
- The pool enforces username uniqueness and normalization; the web only shows the returned field
  errors.
- Turnstile token is required and forwarded the same way as `/login`.
- Success: session cookie is set by the API host, redirect to `/dashboard`.

Document the synthetic email caveat in the UI copy and in [AUTH.md](AUTH.md). Do not ask for an
email address.

## `/dashboard`

Purpose: the miner's landing view after sign-in.

- Server load requires a session; unauthenticated requests redirect to `/login?redirectTo=/dashboard`.
- Sources: pool API account/miner summary and public stats. No database access.
- Panels: active miner sessions, current epoch phase (as reported by the pool), recent shares and
  verdicts, accrued pending/payable balance, rig alerts.
- Empty state: "No miners connected" with a link to `/miners` and miner documentation. Never
  synthesize rows or zero-value charts.
- All times are rendered through `src/lib/format` from Unix milliseconds/ISO in the API payload.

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

All routes use `src/routes/+layout.svelte`: header, repository links, scaffold label, footer. The
layout imports `src/app.css` once. Auth pages may hide the repository links but keep the brand and
footer. Navigation to authenticated routes is hidden when no session exists; route guards are still
enforced server-side.

## Error routes

- `src/routes/+error.svelte` is not scaffolded yet. When added, it must show the status code and a
  plain message, with a link home; no stack traces and no API payload dumps.
- `404` and `500` rendering come from SvelteKit defaults until then.
