# Pages

Status: marketing, auth, and app shells are implemented on the light editorial
system. Commerce is not implemented; surfaces without a pool API contract show
an honest empty state.

## Route map

| Route        | Group     | State                          | Data source                                     | Auth                    |
| ------------ | --------- | ------------------------------ | ----------------------------------------------- | ----------------------- |
| `/`          | marketing | Implemented landing            | None; live status calls `/api/v1/public/status` | Public                  |
| `/protocol`  | marketing | Implemented specification page | Static protocol facts                           | Public                  |
| `/download`  | marketing | Implemented distribution state | Static release contract                         | Public                  |
| `/login`     | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/register`  | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/dashboard` | app       | Implemented account shell      | Layout session guard                            | Required                |
| `/rigs`      | app       | Empty state                    | Pool API (not exposed yet)                      | Required                |
| `/payouts`   | app       | Empty state                    | Pool API ledger (not exposed yet)               | Required                |
| `/ops`       | app       | Empty state                    | Pool API admin overview (not exposed yet)       | Required, admin UI gate |
| `/settings`  | app       | Implemented account identity   | Layout session guard                            | Required                |

Route groups keep URLs unchanged. There is no `/miners` route; the product
surface is rigs.

## Shared shells

- Root `+layout.svelte`: imports `app.css`, renders the skip link, children, and
  the single toast host.
- `(marketing)/+layout.svelte`: paper header with wordmark, Protocol, Download,
  live pool status, session-aware account links, and a 44px mobile menu button.
  Footer holds product links, account links, the licence line, and the current
  protocol draft. The layout runs the GSAP page motion on `main`.
- `(auth)/+layout.svelte`: wordmark, back link, a short editorial statement at
  `lg`, the form on the right, and a one-line footer.
- `(app)/+layout.svelte`: light sidebar at `lg`, sheet navigation below, account
  menu, pool status, and a `max-w-6xl` main. `(app)/+layout.server.ts` verifies
  the session once for all app routes.

Client-side hiding is presentation only; the server layout guard enforces
access.

## Marketing

### `/`

Centered hero with the headline "A community pool for Qubic mining", a concise
sub-line, one primary action, the Rig ID boundary note, and the 3D stage.

Sections, one idea each:

1. **A pool is a set of accounting rules.** What the pool does: useful proof of
   work, native re-scoring, provider-final credit, no custody.
2. **A rig holds one credential.** Four ordered steps: create a Rig ID, connect
   the miner, submit a candidate, settle the share.
3. **Solo pays one identity. PPLNS pays the window.** The accounting boundary:
   explicit binding for solo, PPLNS default, frozen weights and per-share mode.
4. **The provider decides. The pool writes both.** Dark contrast section with
   the GPP/1 message registry and a link to the protocol.
5. **Start with one account.** Honest build state, platform targets, and the
   primary account action.

No counter strip, no system map, no fake dashboard, no grid background.

### `/protocol`

Summarises GPP/1 transport, the canonical endpoint, the session trace, wire
rules, jobs and shares, verdicts and resume, the message registry, compatibility,
and publication status. States that the canonical specification and schema are
not republished on the site yet. No example payload is presented as live.

### `/download`

States that no miner build is published. Lists the 0.1.0 targets (Linux
x64/arm64, macOS arm64), runtime requirements, the checksum installer contract,
stable/beta/nightly channels, explicit updates, pinned rollback, and the
Rig-ID-only first run. No download links or commands that would fail.

## Auth

### `/login`

Username and password sign-in for the web account only. Normalises the username,
redirects through `redirectTo` with `safeRedirectPath`, and shows the pool's
failure copy. Uses the light `Input`, `Label`, `Button`, and `Alert` primitives.

### `/register`

Creates a pool account with username, password, confirmation, and optional
Turnstile. Uses the synthetic `<username>@id.glyph-pool.invalid` email. Redirects
to `/dashboard` only after a session exists. This is a web account, not a miner
credential.

## App

### `/dashboard`

Account overview: username, role, account creation, session expiry, live pool
status, rig activation, and mining activity. Account and session come from the
layout guard; rig stages stay unavailable until the pool reports them.

### `/rigs`

Rig lifecycle surface: create a Rig ID, one-time reveal, copy, connect the miner
with that ID only, observe online state, version, and last share, then rotate or
revoke. Inventory is an explicit empty state until the pool API exposes it.

### `/payouts`

Read-only ledger and payout receipts. Empty until the pool exposes balances,
credit, and payout history. The web never signs or stores a wallet key.

### `/ops`

Admin-only overview. The link appears only for an admin role. Empty until the
pool exposes totals and configuration booleans. Never shows secret values.

### `/settings`

Real account identity from the layout session plus a pointer to `/rigs` for rig
authentication. Password and session controls are stated as not exposed rather
than simulated.

## Error routes

`+error.svelte` shows the status code and plain copy with a link home. No stack
traces or API payload dumps.
