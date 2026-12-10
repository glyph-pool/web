# Pages

Status: marketing, auth, and app shells are implemented on the near-black system. Commerce is not
implemented; surfaces without a pool API contract show an honest empty state.

## Route map

| Route        | Group     | State                          | Data source                                     | Auth                    |
| ------------ | --------- | ------------------------------ | ----------------------------------------------- | ----------------------- |
| `/`          | marketing | Implemented landing            | None; live status calls `/api/v1/public/status` | Public                  |
| `/protocol`  | marketing | Implemented specification page | Static protocol facts                           | Public                  |
| `/download`  | marketing | Implemented distribution state | Static release contract                         | Public                  |
| `/login`     | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/register`  | auth      | Implemented                    | Pool API `/api/auth/*`                          | Public                  |
| `/dashboard` | app       | Implemented account overview   | Pool API `/v1/me/*`                             | Required                |
| `/rigs`      | app       | Implemented rig console        | Pool API rig routes                             | Required                |
| `/payouts`   | app       | Implemented ledger view        | Pool API ledger routes                          | Required                |
| `/settings`  | app       | Implemented account identity   | Layout session guard                            | Required                |
| `/ops`       | app       | Implemented admin overview     | Pool API admin routes                           | Required, admin only    |
| `/api/*`     | route     | Implemented proxy              | `API_ORIGIN`                                    | Forwarded cookie        |

Route groups keep URLs unchanged. There is no `/miners` route; the product surface is rigs. The app
shell reveals the Operations link only when the session role is `admin`; the page also checks the
role server-side and renders a forbidden state for other accounts.

## Shared shells

- Root `layout.tsx`: imports the Fontsource CSS and `globals.css`, sets the dark document, metadata,
  viewport theme color, skip link, and the single toast host.
- `(marketing)/layout.tsx`: sticky session-aware header, GSAP marketing motion, the page, and the
  footer.
- `(auth)/layout.tsx`: brand mark, back link, centered `26rem` content column, and a one-line
  footer. It carries `robots: noindex`.
- `(app)/layout.tsx`: server component. It calls `requirePoolSession()`, redirects to
  `/login?redirectTo=/dashboard` without a session, and renders `AppShell` with the username and
  role. `dynamic = "force-dynamic"`.
- `src/app/api/[...path]/route.ts`: same-origin pool proxy. `/api/auth/*` maps unchanged and
  `/api/v1/*` maps to `/v1/*`.

Client-side hiding is presentation only; the server layout guard enforces access. Feature pages may
call `requirePoolSession()` again for their own redirect target.

## Marketing

### `/`

Centered hero with the headline "A community pool for Qubic mining", a concise sub-line, one primary
action, the Rig ID boundary note, and the 3D stage. Sections, one idea each:

1. **The pool does the accounting.** Re-score, provider verdict, and custody.
2. **A rig connects with one secret.** Four ordered steps from Rig ID to credit, plus the session
   trace.
3. **Two payout modes.** Solo and PPLNS, the weight formula, and the per-share mode rule.
4. **The provider has the final word.** GPP/1 transport, dedup, and the frame-0 floor, with a link to
   the protocol.
5. **Start before the first build.** Account and Rig ID creation, honest release state, and the
   first platform targets.

No counter strip, no system map, no fake dashboard, no grid background, no two-column section grid.

### `/protocol`

Summarises GPP/1 transport, the canonical endpoint, the session trace, wire rules, jobs and shares,
the frame-0 floor, the scoring boundary, the message registry, compatibility, and publication
status. It states that the canonical specification and schema are not republished on the site. No
example payload is presented as live.

### `/download`

States that no miner build is published. Lists the 0.1.0 targets (Linux x64/arm64, macOS arm64),
the bundled scorer and lack of a sidecar, runtime requirements, the checksum and atomic installer
contract, stable/beta/nightly channels, explicit updates, pinned rollback, and the Rig-ID-only first
run. No download links or commands that would fail.

## Auth

### `/login`

Username and password sign-in for the web account only. Normalises the username, redirects through
`redirectTo` with `safeRedirectPath`, and shows the pool's failure copy. Uses the dark `Input`,
`Label`, `Button`, and `Alert` primitives. `useSearchParams` is wrapped in `Suspense`.

### `/register`

Creates a pool account with username, password, confirmation, and optional Turnstile. Uses the
synthetic `<username>@id.glyph-pool.invalid` email. Redirects to `/dashboard` only after a session
exists. This is a web account, not a miner credential. The Turnstile widget clears and resets its
single-use token after a submit.

## App

### `/dashboard`

Account overview: username, role, account creation, session expiry, live pool status, rig
activation, and mining activity. Account and session come from the layout guard; rig stages stay
unavailable until the pool reports them.

### `/rigs`

Rig lifecycle surface: create a Rig ID, one-time reveal, copy, connect the miner with that ID only,
observe online state, version, and last share, then rotate or revoke. Inventory is an explicit empty
state until the pool API exposes it.

### `/payouts`

Read-only ledger and payout receipts. Empty until the pool exposes balances, credit, and payout
history. The web never signs or stores a wallet key.

### `/settings`

Real account identity from the layout session plus a pointer to `/rigs` for rig authentication.
Password and session controls are stated as not exposed rather than simulated.

### `/ops`

Admin-only overview. The link appears only for an admin role. Empty until the pool exposes totals
and configuration booleans. Never shows secret values.

## Error routes

Next serves the default not-found page for unmatched routes. It carries the site shell from the
nearest layout. No stack traces or API payload dumps are rendered.
