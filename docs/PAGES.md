# Pages

Status: the design-system slice is implemented. `/`, `/protocol`, `/download`,
`/login`, `/register`, `/dashboard`, `/rigs`, `/payouts`, `/ops`, and
`/settings` render through independent route-group layouts. Commerce is not
implemented; pages that lack a pool API contract show an honest empty state.

## Route map

| Route        | Group     | State                          | Data source                                     | Auth                    |
| ------------ | --------- | ------------------------------ | ----------------------------------------------- | ----------------------- |
| `/`          | marketing | Implemented landing            | None; live status calls `/api/v1/public/status` | Public                  |
| `/protocol`  | marketing | Implemented summary            | Static architecture facts                       | Public                  |
| `/download`  | marketing | Implemented distribution state | Static release contract                         | Public                  |
| `/login`     | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/register`  | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/dashboard` | app       | Implemented account shell      | Layout session guard                            | Required                |
| `/rigs`      | app       | Empty state                    | Pool API (not exposed yet)                      | Required                |
| `/payouts`   | app       | Empty state                    | Pool API ledger (not exposed yet)               | Required                |
| `/ops`       | app       | Empty state                    | Pool API admin overview (not exposed yet)       | Required, admin UI gate |
| `/settings`  | app       | Implemented account identity   | Layout session guard                            | Required                |

Route groups keep the URLs unchanged. `/miners` was replaced by `/rigs`; there is
no miner-level account surface.

## Shared shells

- Root `+layout.svelte`: imports `app.css`, renders the skip link, children, and
  the single toast host. No header.
- `(marketing)/+layout.svelte`: public header and footer, session-aware account
  links, live pool status. No app sidebar and no GitHub links.
- `(auth)/+layout.svelte`: centered minimal shell with wordmark and back link.
- `(app)/+layout.svelte`: sidebar on desktop, left sheet on mobile, account menu,
  live pool status. `(app)/+layout.server.ts` verifies the pool session once for
  all app routes and returns username, role, and session expiry.

Client-side hiding is presentation only; the server layout guard enforces
access.

## Marketing

### `/`

A real-data-free landing page with a restrained pixel-console motif. Sections:
hero and CTAs, pool system model, how the pool is shaped, the rig path, and the
current state. The live status component reports checking/ok/degraded/offline/
unavailable; no hashrate, epoch, share, or balance number is invented. There are
no repository links.

### `/protocol`

Summarises GPP/1 transport, Rig ID authentication, jobs/shares, verdicts, and
resume. States that the canonical specification and schema are not republished
on the site yet. No example endpoint that looks live.

### `/download`

States that no miner build is published. Lists the planned targets (Linux
x64/arm64, macOS arm64), channels (stable/beta/nightly), checksum install
contract, and the Rig ID-only connection rule. No download links or commands
that would fail.

## Auth

### `/login`

Username/password sign-in for the web account only. Normalises the username,
redirects through `redirectTo` with `safeRedirectPath`, and shows generic failure
copy. Uses shadcn `Input`, `Label`, `Button`, and `Alert`.

### `/register`

Creates a pool account with username, password, confirmation, and optional
Turnstile. Uses the synthetic `<username>@id.glyph-pool.invalid` email. Redirects
to `/dashboard` only after a session exists. This is a web account, not a miner
credential.

## App

### `/dashboard`

Account console: username, role, account creation, session expiry, live pool
status, and a four-step activation rail. Account and session are marked done
from real layout data; Rig ID and rig-online stages are unknown until the pool
reports them. The page never renders zero as measured mining data.

### `/rigs`

Rig lifecycle surface. Explanation: create a Rig ID, one-time reveal, copy,
connect the miner with that ID only, observe online/offline + version + last
share, rotate or revoke. Inventory is an explicit empty state until the pool API
exposes it; no create button is simulated.

`src/lib/components/rigs/RigIdReveal.svelte` is the presentational one-time
reveal/copy panel for the page that wires real create/rotate responses.

### `/payouts`

Read-only ledger and payout receipts. Empty until the pool exposes balances,
credit, and payout history. The web never signs or stores a wallet key.

### `/ops`

Admin-only overview. UI link appears only for an admin role. Empty until the
pool exposes totals and configuration booleans. Never shows secret values.

### `/settings`

Real account identity from the layout session plus a pointer to `/rigs` for Rig
authentication. Password and session controls are stated as not exposed rather
than simulated.

## Error routes

`+error.svelte` is not scaffolded yet. When added it must show the status code
and plain copy with a link home; no stack traces or API payload dumps.
