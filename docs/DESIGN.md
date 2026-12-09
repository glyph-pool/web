# Design system

Status: implemented for marketing, auth, and app shells. This document is the
source of truth for tokens, type, layout, components, and motion.

## Direction

Editorial technical. A warm paper canvas, ink text, precise hairlines, and one
solid cobalt accent. Type and whitespace carry the interface; there is no grid
background, no pixel motif, no gradient, no glow, and no decorative dashboard
chrome.

The page should read like a well-set technical publication: a centered hero for
the product, asymmetric editorial sections for the argument, real protocol
facts, and no invented metrics.

Rules:

- No purple, gradients, glow, glass, or soft shadows as decoration.
- No eyebrow labels, counters, stat strips, or fake product screenshots.
- Numbers appear only when the pool, the protocol, or the source reports them.
  Unknown values stay unavailable; zero is never substituted.
- Dark sections are used once as contrast on the landing page. They use solid
  ink, never a gradient.
- Auth stays calm and centered. The app shell stays light and quiet.

## Stack

[SvelteKit](https://svelte.dev/docs/kit) with Svelte 5, Tailwind 4, and
[shadcn-svelte](https://shadcn-svelte.com) primitives. Components live under
`src/lib/components/ui`; import from each folder's `index.js`.

Icons come from `@solar-icons/svelte` with the linear weight. Lucide is not a
dependency. The toast host is mounted once in the root layout.

## Tokens

Defined as Tailwind 4 `@theme` variables in `src/app.css`.

| Token                      | Value     | Use                                                |
| -------------------------- | --------- | -------------------------------------------------- |
| `--color-paper`            | `#f2efe8` | Page ground                                        |
| `--color-card`             | `#faf8f3` | Raised card, input, popover                        |
| `--color-ink`              | `#0b0c0d` | Primary text, ink sections, primary badge          |
| `--color-ink-soft`         | `#33312c` | Body copy                                          |
| `--color-muted-foreground` | `#6b6459` | Secondary copy, labels                             |
| `--color-faint`            | `#797267` | Tertiary metadata                                  |
| `--color-line`             | `#d8d2c6` | Hairline borders                                   |
| `--color-line-strong`      | `#bdb6a8` | Input borders, strong rules                        |
| `--color-primary`          | `#2547ff` | The one accent: primary action, focus, active mark |
| `--color-destructive`      | `#b42318` | Errors only                                        |

shadcn aliases:

| Variable               | Value       |
| ---------------------- | ----------- |
| `--background`         | paper       |
| `--foreground`         | ink         |
| `--card`               | card        |
| `--popover`            | card        |
| `--primary`            | cobalt      |
| `--primary-foreground` | white       |
| `--secondary`          | `#eae6dc`   |
| `--muted`              | `#eae6dc`   |
| `--muted-foreground`   | `#6b6459`   |
| `--accent`             | `#e8e4da`   |
| `--border`             | line        |
| `--input`              | line strong |
| `--ring`               | cobalt      |
| `--radius`             | `0.25rem`   |

Legacy `ink-*` and `bone-*` aliases remain temporarily mapped to the light
system while app pages migrate. New code uses only the semantic names.

## Typography

Loaded locally through Fontsource. No font request leaves the origin.

| Role   | Family                   | Package                                |
| ------ | ------------------------ | -------------------------------------- |
| Body   | Instrument Sans Variable | `@fontsource-variable/instrument-sans` |
| Accent | Instrument Serif         | `@fontsource/instrument-serif`         |
| Code   | Geist Mono Variable      | `@fontsource-variable/geist-mono`      |

Rules:

- Headings are Instrument Sans at 500, sentence case, tight tracking
  (`-0.02em` to `-0.045em`). The hero uses `.display`.
- Instrument Serif is an accent: one statement, a numeral, or a single aside.
  It is not a second heading family.
- Body text is 15 to 18px with 1.6 to 1.75 line height. Meta text is 12 to 14px.
  Nothing smaller than 12px.
- Mono is for protocol message names, IDs, endpoints, and numeric tables only.
- No uppercase label system. Labels are sentence case at 13px and 500.

## Layout

- `.wrap` is the one content width: `min(100% - 2 * gutter, 76rem)`, gutter
  `clamp(1.25rem, 4vw, 4rem)`.
- Marketing sections use large vertical padding (`clamp(5.5rem, 10vw, 9rem)`)
  and a 12-column grid at `lg`.
- The hero is centered and fills the first screen. The 3D stage sits under the
  words inside the same viewport.
- Auth uses a 5/5 split at `lg`: a short editorial statement on the left, the
  form on the right. Below `lg` the statement is hidden and the form is centered.
- The app shell uses a 15.5rem sticky sidebar at `lg`, a 4.5rem top bar below
  `lg`, and a `max-w-6xl` content area. Pages own their `h1` through `PageHeader`.
- All interactive targets are at least 44px on touch.

## Components

| Component        | Path                                         | Purpose                                                         |
| ---------------- | -------------------------------------------- | --------------------------------------------------------------- |
| `BrandMark`      | `src/lib/components/BrandMark.svelte`        | Mark plus sentence-case wordmark                                |
| `PoolStatus`     | `src/lib/components/PoolStatus.svelte`       | Dot plus text; checking, online, degraded, offline, unavailable |
| `AppNav`         | `src/lib/components/AppNav.svelte`           | Sidebar and mobile nav with cobalt active rule                  |
| `AppAccountMenu` | `src/lib/components/AppAccountMenu.svelte`   | Account menu and sign out                                       |
| `PageHeader`     | `src/lib/components/PageHeader.svelte`       | Page `h1`, description, actions                                 |
| `EmptyState`     | `src/lib/components/EmptyState.svelte`       | Honest unavailable panel                                        |
| `HeroScene`      | `src/lib/components/HeroScene.svelte`        | Decorative 3D stage with a still fallback                       |
| `RigIdReveal`    | `src/lib/components/rigs/RigIdReveal.svelte` | One-time Rig ID panel with copy feedback                        |
| `Turnstile`      | `src/lib/components/Turnstile.svelte`        | Cloudflare challenge, light theme                               |

`PixelSteps`, `StatusSprite`, and the old landing console are removed. Do not
reintroduce a second status mark, step rail, or card frame.

## Controls

- Primary: solid cobalt, white label, 44px high, radius 4px. One per view.
- Secondary: transparent with a hairline ink border; hover fills with paper.
- Ghost: muted text, secondary fill on hover.
- Text actions use `.link-quiet`, which draws a hairline underline.
- Hover changes colour and lifts 1px; press drops 1px and scales 0.99. No glow,
  tilt, or shadow.
- Inputs are 44px high, card ground, hairline border, cobalt focus ring.
- Disabled controls keep their text and reduce opacity.

## Status language

| State             | Presentation                                      |
| ----------------- | ------------------------------------------------- |
| Checking          | hollow dot, "Checking pool status"                |
| Online            | cobalt dot, "Pool ok" plus version when available |
| Degraded          | ink dot, "Pool degraded"                          |
| Offline           | ink dot, "Pool offline"                           |
| Unavailable       | hollow dot, "Status unavailable"                  |
| Unreported metric | "Not reported" or "Unavailable", never `0`        |

The dot is always paired with text. Status is never colour alone.

## Motion

GSAP drives the marketing hero entrance and two editorial reveals. CSS drives
hover and press states.

- Hero: the headline words rise out of masks, then the sub-line, actions, and
  note fade up. The 3D stage settles from 0.985 scale. About 1.2s total.
- Reveals: `[data-reveal]` fades and rises 22px once in view.
  `[data-reveal-image]` wipes once. Neither pins, scrubs, or blocks scrolling.
- Reduced motion: no split, no hidden content. The scene keeps its still and all
  content is visible at rest.
- No scroll-jacking, smooth-scroll library, parallax text, or looping decoration.
- Auth card fades up once over 480ms.

## Responsive

| Width   | Behaviour                                                                                                                                                   |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<640`  | One column; marketing nav becomes a full-width panel; app sidebar becomes a left sheet; tables scroll inside their own wrapper; buttons full width in forms |
| `640+`  | Marketing account links inline; two-column rows; app content padding grows                                                                                  |
| `768+`  | Primary marketing nav inline; full header                                                                                                                   |
| `1024+` | Auth split appears; app sidebar sticky; landing sections use 12 columns                                                                                     |
| `1280+` | Content stays capped at 76rem                                                                                                                               |

Long usernames, Rig IDs, and hashes truncate or break inside their own columns.
The page never scrolls sideways at 390.

## Accessibility

- `:focus-visible` is a 2px cobalt outline with 3px offset.
- Skip link targets `#main` in every layout.
- Every icon-only control has an accessible name.
- Headings step down one level. Each page has one `h1`.
- Decorative visuals are `aria-hidden`. HeroScene has no focusable elements.
- Body text meets 4.5:1 on paper. Muted text is used for secondary copy only.
- Status and state are text-led, never colour-only.

## Verification

- `bun run check`
- `bun run test`
- `bun run lint`
- `bun run build`
- Browser pass at 1440, 1024, 768, and 390 for marketing, auth, and app shells.
