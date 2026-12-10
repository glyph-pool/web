# Design system

Status: implemented for marketing, auth, and app shells. This document is the source of truth for
tokens, type, layout, components, and motion.

## Direction

One near-black canvas, one raised surface, one ink, two muted tones, and one cobalt accent. The
shared UI reads like a terminal HUD from a pixel-art game: chunky low-radius controls, flat panel
frames with pixel corner brackets, terrain edges on the chrome, and segmented status marks. Type stays precise and the
content stays one column. There is no light theme, no serif, no gradient, no glow, and no grid
background.

The page reads like a technical field manual for a mining pool: a centered hero, one idea per
section, real protocol facts, and no invented metrics.

Rules:

- Dark only. The document sets `color-scheme: dark` and the only `:root` palette is near-black.
- No purple, gradients, glow, glass, or shadows. Panels are flat frames with pixel corners.
- No eyebrow labels, counters, stat strips, or fake product screenshots.
- Numbers appear only when the pool, the protocol, or the source reports them. Unknown values stay
  unavailable; zero is never substituted.
- One column of content. Marketing uses a centered hero and a `42rem` argument column. App pages
  center a wider content area. There is no sidebar.
- Hairlines are functional. Sections are separated by space and HUD surfaces, not borders everywhere.
- Micro-labels are mono, uppercase, and small. Body copy is not.

## Stack

[Next.js](https://nextjs.org) App Router with React 19, TypeScript strict, and Tailwind CSS 4.
[shadcn](https://ui.shadcn.com) primitives live in `src/components/ui`; the `radix-nova` style uses
`radix-ui` directly. Icons come from Lucide. The toast host is mounted once in the root layout.

GSAP drives the marketing hero entrance and scroll reveals. three.js renders `HeroScene` behind a
still fallback.

## Tokens

Defined as CSS variables on `:root` in `src/app/globals.css` and mapped through Tailwind's `@theme
inline`. Dark is not a variant; it is the only palette.

| Token           | Value     | Use                                         |
| --------------- | --------- | ------------------------------------------- |
| `--paper`       | `#070708` | Page ground                                 |
| `--paper-raised`| `#0d0d0f` | Cards, raised surfaces, inputs, popovers    |
| `--paper-sunk`  | `#0a0a0c` | Inset surfaces and the sidebar palette      |
| `--ink`         | `#f4f4f2` | Primary text                                |
| `--ink-soft`    | `#c6c5bf` | Code, secondary strong text                 |
| `--faint`       | `#8b8a83` | Tertiary metadata                           |
| `--line`        | `#1d1d21` | Hairline borders where needed               |
| `--line-strong` | `#2e2e34` | Input borders, strong rules                 |
| `--cobalt`      | `#4169ff` | The one accent: action, focus, active mark  |
| `--radius`      | `0.25rem` | Base radius; surfaces use `1.6×`            |

The shadcn variables (`--background`, `--card`, `--primary`, `--muted`, `--border`, `--ring`, and
the rest) alias these tokens, so primitives inherit the product palette instead of a default theme.

## Type

- Display and body: **Instrument Sans Variable**. Headlines use weight 500, tracking `-0.045em`,
  and line-height `0.98`.
- Code and protocol facts: **Geist Mono Variable**.
- Marketing body: 16 to 17px with relaxed leading. Metadata: 12 to 13px. App body: 14 to 15px.
- `h1` to `h4` use balanced wrapping; paragraphs use pretty wrapping.

## Layout

| Class             | Width                                            |
| ----------------- | ------------------------------------------------ |
| `.wrap`           | `min(100% - 2 × gutter, 76rem)`, centered        |
| `.content-column` | `min(100% - 2 × gutter, 42rem)`, centered        |
| `.app-content`    | `min(100% - 2 × gutter, 72rem)`, centered        |
| `.hero-stage`     | `min(100%, 48rem)`, `12rem` to `21rem` tall      |

The gutter is `clamp(1.25rem, 4vw, 4rem)`. The marketing header is a 64px grid with the brand on the
left, primary navigation centered, and account actions on the right. Below `md`, navigation moves
into a right sheet. The app shell uses the same 64px top bar and puts all navigation in the header;
there is no sidebar at any width.

## Components

- `BrandMark` renders the original Glyph PNG mark with the wordmark. The same artwork supplies the
  favicon and app icons. Do not redraw it as a generic glyph.
- `SiteHeader` is session-aware on the client. It reserves the account area, shows Sign in and
  Create account for anonymous visitors, and switches to Dashboard plus an account menu after
  better-auth resolves a session.
- `SiteFooter` holds the product links, the live pool status, and the licence and protocol line.
- `AppShell` is the top-nav authenticated shell. It receives the session from the server layout and
  exposes stable classes: `.app-shell`, `.app-header`, `.app-bar`, `.app-nav`, `.app-main`, and
  `.app-content`.
- `PoolStatus` polls `/api/v1/public/status` every 30 seconds, shows a five-block segmented meter,
  and fails closed to "Status unavailable".
- `Turnstile` loads Cloudflare's explicit-render script once, mounts the dark widget, and supports a
  reset signal for spent tokens.
- `MarketingMotion` runs GSAP only after mount and skips everything under reduced motion.

## Motion

- Hero entrance: opacity and 16px rise, 0.8s, `power3.out`, 80ms stagger. It runs once per route.
- Scroll reveals: opacity and 18px rise, 0.65s, `power2.out`, beginning when the element is 12% from
  the viewport bottom. They play once.
- Hover: links draw their underline, navigation changes color, buttons shift background and border
  only. Nothing lifts, presses, tilts, pins, scrubs, or moves with the scroll.
- Reduced motion disables GSAP, transitions, and the auth card entrance. Content is visible without
  JavaScript.

## Controls

- Buttons are 2px radius with a 1px strong border and no shadow. Hover changes background and border;
  nothing moves. Ghost and link variants stay flat.
- Inputs are 2px radius, sunken, and carry a 2px inset shadow. Focus switches the border and outline
  to cobalt.
- HUD surfaces use a 1px strong border and pixel corner brackets. There is no elevation. The header
  and footer carry a pixel-terrain edge.
- Badges, avatars, popovers, sheets, alerts, and dropdowns use the same square language.
- Status marks are five small blocks: cobalt when online, ink when degraded, faint when offline, and
  outlined when unknown.

## Marketing rules

- The hero names the product and the category, states one real fact, and offers one primary action.
- Every section has one idea and one heading. Headings contain nouns.
- No two-column page layouts. Data tables and short data rows are allowed inside a single column.
- The protocol panel and payout formula use Geist Mono for real values.
- Copy is plain and specific. No eyebrow labels, counters, em dashes, boundary reminders, or
  invented metrics.

## Auth

Auth is an isolated centered column at `27rem`: the Glyph logo links home above a pixel-framed
panel, and there is no marketing header or footer. The panel holds the heading, fields, state and
links. Labels are mono and uppercase. Errors use the destructive alert. The card enters once on load.

## App

The app shell is a sticky top bar over the near-black canvas. Content is centered at `72rem`. Page
headers use a 2rem to 2.75rem heading, one line of context, then surfaces. Feature pages own their
interior layout; the shell only supplies navigation, account, status, and the content column.
