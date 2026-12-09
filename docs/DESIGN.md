# Design system

Status: implemented for the marketing, auth, and app shells. This document is the
source of truth for tokens, primitives, and layout rules; pages are filled in
later slices.

## Direction

Graphite and bone, monochrome, hairline-led. The interface reads like an
instrument panel for a mining rig: precise spacing, visible structure, square
corners, tabular numbers. A restrained pixel-game motif supplies the rig-console
character — grid fields, sprite-like status marks, hard-offset frames, stepped
rules — without turning the product into a game or inventing dashboard imagery.

Rules:

- No purple, gradients used as decoration, glow, glass, soft shadows, or emoji
  labels.
- No GitHub links, repository tables, star counts, marketplace sections, or
  developer-vanity content.
- No fake metrics. Numeric surfaces show pool-reported values, an explicit
  unavailable state, or nothing.
- Auth stays clean: centered, calm, no pixel console chrome.
- The pixel language is geometry, not evidence. A pixel scene rendered from real
  state must say what it represents; otherwise it is `aria-hidden` decoration.

Read the global `unslop`, `emil-design-eng`, `apple-design`, and `break-ui`
skills as direction for reviews. Derive decisions from the product: a mining
pool is operated, not browsed.

## shadcn-svelte

The component layer is [shadcn-svelte](https://shadcn-svelte.com) v1.8 with
Svelte 5 and Tailwind 4.

- `components.json` configures the `nova` style, CSS at `src/app.css`, aliases
  under `$lib`, and utilities at `$lib/utils`.
- `$lib/utils` exports `cn` from the `cn` package plus the standard component
  prop helpers.
- Generated primitives live in `src/lib/components/ui/*` and are owned by this
  design system. They have been restyled to the graphite/bone tokens; do not
  reintroduce default shadcn colors, radii, or shadows.
- The shadcn CSS variables are aliases of the brand tokens. The brand is the
  source of truth; never replace it with a default shadcn palette.
- Icons come from `@solar-icons/svelte` (Solar, linear weight). Lucide is not a
  dependency. `shadcn-svelte add` may generate Lucide imports; replace them with
  the matching Solar `*LinearIcon` named export before committing.
- The toast host is mounted once in the root layout.

## Tokens

Defined as Tailwind 4 `@theme` variables in `src/app.css`. Names map directly to
utilities (`bg-ink-900`, `text-bone-300`, `border-line`).

| Token                 | Value     | Use                                          |
| --------------------- | --------- | -------------------------------------------- |
| `--color-ink-950`     | `#08080a` | Page background                              |
| `--color-ink-900`     | `#0d0d10` | Raised panels, cards, inputs                 |
| `--color-ink-800`     | `#141418` | Secondary panels, active nav                 |
| `--color-ink-700`     | `#1d1d22` | Hover surfaces, inactive fills               |
| `--color-bone-50`     | `#f4f3ef` | Primary text, primary button                 |
| `--color-bone-100`    | `#e8e6e0` | Headings, emphasized values                  |
| `--color-bone-300`    | `#b9b6ae` | Body copy                                    |
| `--color-bone-500`    | `#84817a` | Labels, metadata, secondary copy             |
| `--color-line`        | `#26262c` | Hairline borders, dividers                   |
| `--color-line-strong` | `#3a3a42` | Strong borders, focus neighbors, frame edges |

shadcn aliases (do not use a raw default value):

| shadcn variable | Brand token   |
| --------------- | ------------- |
| `--background`  | `ink-950`     |
| `--foreground`  | `bone-100`    |
| `--card`        | `ink-900`     |
| `--popover`     | `ink-900`     |
| `--primary`     | `bone-50`     |
| `--secondary`   | `ink-800`     |
| `--muted`       | `ink-800`     |
| `--muted-fg`    | `bone-500`    |
| `--accent`      | `ink-700`     |
| `--border`      | `line`        |
| `--input`       | `line-strong` |
| `--ring`        | `bone-300`    |
| `--destructive` | `bone-50`     |
| `--radius`      | `0rem`        |
| `--sidebar`     | `ink-900`     |

There is no accent hue. Destructive actions are distinguished by copy,
inversion, and border strength, not traffic-light color. If a future surface
genuinely needs semantic color, add it to this table first.

## Typography

Loaded locally through Fontsource; no Google Fonts request at runtime.

| Role    | Family                 | Package                              | Notes                                                        |
| ------- | ---------------------- | ------------------------------------ | ------------------------------------------------------------ |
| Display | Space Grotesk Variable | `@fontsource-variable/space-grotesk` | Headings, wordmark; tight tracking (`-0.02em` to `-0.035em`) |
| Body    | Geist Variable         | `@fontsource-variable/geist`         | Default `font-sans`; 14–18px for prose                       |
| Mono    | Geist Mono Variable    | `@fontsource-variable/geist-mono`    | Labels, numbers, Rig IDs, hashes, status                     |

Rules:

- Display headings are sentence case; only mono labels use uppercase.
- Mono labels are 10–11px with `letter-spacing: 0.14em–0.18em`.
- Use `tabular-nums` for counts, balances, hashrates, timers, and IDs.
- Body line length stays near 60–70 characters (`max-w-xl`/`max-w-2xl`).
- Never letter-space body copy.

Suggested scale:

| Purpose      | Class                                                                            |
| ------------ | -------------------------------------------------------------------------------- |
| Hero         | `text-[2.6rem] sm:text-6xl lg:text-[4.25rem] leading-[1.04] tracking-[-0.035em]` |
| Page title   | `text-3xl leading-tight tracking-[-0.03em]`                                      |
| Card heading | `text-xl tracking-[-0.02em]`                                                     |
| Body         | `text-sm sm:text-base leading-relaxed`                                           |
| Eyebrow      | `eyebrow` utility: mono 11px, `0.18em`, uppercase, bone-500                      |

## Layouts and route groups

Route groups keep URLs unchanged and let each surface own its chrome.

| Group        | Routes                                                 | Layout                                                                        |
| ------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Marketing    | `/`, `/protocol`, `/download`                          | `(marketing)/+layout.svelte`: public header, footer, no app sidebar           |
| Auth         | `/login`, `/register`                                  | `(auth)/+layout.svelte`: centered, minimal, no app chrome                     |
| App          | `/dashboard`, `/rigs`, `/payouts`, `/ops`, `/settings` | `(app)/+layout.svelte`: sidebar, account menu, live pool status, mobile sheet |
| Global shell | all                                                    | root `+layout.svelte`: CSS, skip link, toast host only                        |

- Marketing header: wordmark, `protocol` and `download`, live pool status on
  `md+`, session-aware account links. Footer: product/account navigation,
  status, Apache-2.0 line. No GitHub links.
- Auth shell: wordmark, back link, centered content, single legal footer. No
  sidebar and no pixel console.
- App shell: fixed-width sidebar on `lg+`; below `lg` the sidebar becomes a
  left sheet opened by a 44px menu button. Navigation uses Solar linear icons
  and an active hairline block. Account menu (`DropdownMenu`) shows username,
  role, and sign out. Pool status sits in the sidebar footer and mobile header.
- The app layout server load verifies the session once for all app routes and
  returns the account identity, role, and session expiry. Pages must not
  duplicate the guard.
- Content width inside the app is `max-w-6xl` with `px-5 sm:px-8`; the layout
  owns that container.

## Components and patterns

Shared components:

| Component        | Path                                         | Purpose                                                      |
| ---------------- | -------------------------------------------- | ------------------------------------------------------------ |
| `BrandMark`      | `src/lib/components/BrandMark.svelte`        | Mark plus wordmark                                           |
| `PoolStatus`     | `src/lib/components/PoolStatus.svelte`       | Polls `/api/v1/public/status`; explicit checking/unavailable |
| `StatusSprite`   | `src/lib/components/StatusSprite.svelte`     | 3×3 sprite mark; always paired with text                     |
| `AppNav`         | `src/lib/components/AppNav.svelte`           | Sidebar/mobile nav, active state                             |
| `AppAccountMenu` | `src/lib/components/AppAccountMenu.svelte`   | Account dropdown and sign out                                |
| `PageHeader`     | `src/lib/components/PageHeader.svelte`       | Eyebrow, page `h1`, description, actions                     |
| `EmptyState`     | `src/lib/components/EmptyState.svelte`       | Honest unavailable/empty panel                               |
| `PixelSteps`     | `src/lib/components/PixelSteps.svelte`       | Chunky step rail; state must be real or unknown              |
| `RigIdReveal`    | `src/lib/components/rigs/RigIdReveal.svelte` | One-time Rig ID panel with copy feedback                     |

Primitives: `button`, `input`, `label`, `card`, `badge`, `separator`, `table`,
`tabs`, `dropdown-menu`, `sheet`, `tooltip`, `skeleton`, `alert`, `sonner`,
`avatar` under `src/lib/components/ui/`. Pages import from the folder
`index.js`, not individual files.

Do not add a second dialog, menu, toast, or table implementation. If a primitive
is missing, add the shadcn-svelte component, restyle it here, and document it.

## Rig surfaces

Product rule: a user creates a Rig ID in the dashboard; the miner connects with
that Rig ID only. There is no miner-level registration, password, account, or
separate miner login.

Planned `/rigs` surface (honest empty state until the pool API exposes it):

1. **Create** — the pool generates the Rig ID and reveals it exactly once.
2. **Reveal** — `RigIdReveal` shows the ID with a copy action and a warning that
   it cannot be shown again.
3. **Connect** — the miner stores only the Rig ID; no account password enters
   the miner.
4. **Observe** — online/offline, miner version, and last share are shown as
   reported; unreported values render as unavailable, never zero.
5. **Rotate / revoke** — rotation issues a new one-time ID and invalidates the
   old one; revoke disconnects the rig. History stays in the ledger.

Do not build miner credential screens, "miner login" forms, or account-password
configuration for the miner.

## Pixel language

Utilities in `src/app.css`:

- `pixel-grid` — square grid field for hero and console backgrounds.
- `pixel-frame` — hairline frame with hard offset depth; no blur.
- `pixel-rule` — stepped 2px rule for console sections.

Rules:

- Pixel geometry frames content; it never represents data by itself.
- A pixel status mark must derive from real state (`StatusSprite`); decorative
  blocks carry `aria-hidden="true"`.
- Step rails represent actual stages and mark unknown stages explicitly.
- No animated sprites, ambient loops, scanlines that move, or fake terminal
  readouts.
- Keep the pixel vocabulary restrained: one console frame per screen region is
  enough.

## Controls

- Primary action: `bg-bone-50 text-ink-950`, square, mono 11px uppercase,
  `h-11` on mobile and `h-10` on desktop.
- Secondary action: transparent with `border-line-strong`.
- Ghost action: transparent, bone-300, `ink-800` hover.
- Hover shifts color and border only; no scale, translate, or glow.
- Disabled: visible text remains, opacity is reduced; no invented hover.
- Inputs: `bg-ink-950`, `border-line-strong`, `h-11`, mono, focus border
  `bone-300` plus the global outline.
- Labels sit above inputs, mono uppercase 10px.
- Buttons use `Button`; do not hand-roll a second button style for pages.

## Status language

| State             | Presentation                                                |
| ----------------- | ----------------------------------------------------------- |
| Checking          | corner sprite, `checking pool`, bone-500                    |
| Operational       | lit sprite, `pool ok`, bone-50 text; version when available |
| Degraded          | sprite plus `pool degraded`; never color alone              |
| Offline           | sprite plus `pool offline`                                  |
| Unavailable       | sprite plus `pool status unavailable`; no fallback data     |
| Unreported metric | `not reported` / `unavailable` text, never `0`              |

The pool status component polls the same-origin `/api/v1/public/status` every
30 seconds, refreshes on visibility, and aborts on unmount. It renders the
pool's `status` and `version` only.

## Motion

- Duration 120–220ms, `ease-out` for entrances, color/border transitions only
  for state changes.
- No looping, ambient, or decorative animation. No animated numbers.
- `Skeleton` is a static block, not a shimmer.
- Overlays may fade/slide in briefly; they must not bounce.
- `prefers-reduced-motion: reduce` collapses animation and transition durations
  to `0.01ms` and disables smooth scrolling. Do not rely on motion to convey
  state.

## Responsive behavior

| Breakpoint | Width    | Behaviour                                                                                                                          |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| base       | `<640px` | Single column; app sidebar hidden behind a sheet; marketing nav on a second row; tables become cards or scroll; 44px touch targets |
| `sm`       | `640px`  | Marketing primary nav inline; two-column card grids; app content padding increases                                                 |
| `md`       | `768px`  | Pool status appears in marketing header; tables may keep columns; two-column consoles                                              |
| `lg`       | `1024px` | App sidebar appears and becomes sticky; dashboard splits console/panel; three-column feature grids                                 |
| `xl`       | `1280px` | No additional layout changes; content stays capped at `max-w-6xl`                                                                  |

Long usernames, Rig IDs, and counts must truncate with `min-w-0`/`break-all`
rather than forcing horizontal page overflow. The app sidebar scrolls its nav
region independently on short viewports.

## Accessibility and contrast

- bone-50 on ink-950 is primary; bone-300 on ink-950 is the minimum for body
  copy. Do not use bone-500 for essential copy.
- Global `:focus-visible` is a 1px bone-50 outline with 3px offset. Never remove
  it. Icon-only controls need an accessible name.
- Touch targets are at least 44px on mobile.
- Status is never color-only; the sprite is `aria-hidden` and text is adjacent.
- Every page has one `h1`; sections step through `h2`/`h3`. `PageHeader` owns the
  app page `h1`.
- Skip link is in the root layout and targets `#main`, which every layout
  provides.
- Use semantic `nav`, `main`, `header`, `footer`, `ol`/`ul`; do not use a table
  for layout.
- Images that are not the product mark use empty `alt`; the mark is decorative
  in the wordmark and labelled by the surrounding link.
- Empty, loading, and error states are visible and text-led. `Skeleton` is used
  only for a real pending fetch, never as decoration.

## Page map

- `/` — marketing landing: product, live pool status, architecture, rig path,
  current state.
- `/protocol` — GPP/1 summary; canonical artifacts are not republished yet.
- `/download` — miner distribution state; no build is published yet.
- `/login`, `/register` — account auth (user account, not miner credentials).
- `/dashboard` — account panel, real session values, rig/activation rail.
- `/rigs` — Rig ID lifecycle and rig inventory; empty until the API exists.
- `/payouts` — ledger and payout receipts; empty until the API exists.
- `/ops` — admin overview; empty until the API exists.
- `/settings` — account identity and Rig authentication guidance.

No `/miners` route: the product surface is Rigs. No public `/status` route in
this slice; the live status component is embedded in the shells.

## Verification

- `bun run check`
- `bun run lint`
- `bun run test`
- `bun run build`
- Browser pass at 390px and 1440px for marketing, auth, and app shells.
