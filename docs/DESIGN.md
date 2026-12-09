# Design system

Status: scaffold. The tokens and primitives below live in `src/app.css`; the landing page uses
them. Any future component must reuse these values rather than introduce a parallel palette.

## Direction

Graphite and bone, monochrome, hairline-led. The interface should read like a terminal-adjacent
instrument panel: precise spacing, visible structure, no glow, no gradients used as decoration, no
rounded cards. Structural lines and corner marks do the framing. Space Grotesk carries display
type; Geist handles body copy; Geist Mono carries labels, values, hashes, balances, and status.

The brand mark is a fixed asset, not a redraw: `static/brand/glyph-on-dark.png` for the default dark
surface and `static/brand/glyph-on-light.png` for light surfaces. Both are 1024×1024 transparent
PNGs of the Glyph Pool pickaxe disk. The dark variant uses a white disk with the pickaxe cut out; the
light variant uses the original black disk with the pickaxe cut out. `glyph-pool-mark-solid.png` is
the opaque black-disk/white-pickaxe form used for favicons, PWA icons, and social avatars.

## Tokens

Defined as Tailwind 4 `@theme` variables in `src/app.css`. Names map directly to utilities
(`bg-ink-900`, `text-bone-300`, `border-line`).

| Token                 | Value     | Use                                          |
| --------------------- | --------- | -------------------------------------------- |
| `--color-ink-950`     | `#08080a` | Page background                              |
| `--color-ink-900`     | `#0d0d10` | Raised panels, inputs                        |
| `--color-ink-800`     | `#141418` | Secondary panels                             |
| `--color-ink-700`     | `#1d1d22` | Hover surfaces, inactive fills               |
| `--color-bone-50`     | `#f4f3ef` | Primary text, primary button                 |
| `--color-bone-100`    | `#e8e6e0` | Headings, emphasized values                  |
| `--color-bone-300`    | `#b9b6ae` | Body copy                                    |
| `--color-bone-500`    | `#84817a` | Labels, metadata, secondary copy             |
| `--color-line`        | `#26262c` | Hairline borders, dividers                   |
| `--color-line-strong` | `#3a3a42` | Corner frames, strong borders, hover borders |

No accent hue is defined. Status is expressed with text and monochrome dots, not traffic-light
colors. If a future surface needs semantic color (destructive action, error), add it explicitly to
the token table and docs rather than inlining a hex value.

## Typography

Loaded locally through Fontsource; no Google Fonts request at runtime.

| Role    | Family                 | Package                              | Notes                                                        |
| ------- | ---------------------- | ------------------------------------ | ------------------------------------------------------------ |
| Display | Space Grotesk Variable | `@fontsource-variable/space-grotesk` | Headings, wordmark; tight tracking (`-0.02em` to `-0.035em`) |
| Body    | Geist Variable         | `@fontsource-variable/geist`         | Default `font-sans`; 15–18px for prose                       |
| Mono    | Geist Mono Variable    | `@fontsource-variable/geist-mono`    | Labels, numbers, addresses, hashes                           |

Rules:

- Display headings are sentence case, never all caps.
- Mono labels are lowercase or uppercase with `letter-spacing: 0.14em–0.18em`, 10–11px.
- Use `font-variant-numeric: tabular-nums` for tables, balances, hashrates, and timers once those
  views exist; the utility is `tabular-nums` in Tailwind.
- Body line length stays near 60–70 characters (`max-w-xl`/`max-w-2xl`).
- Never letter-space body copy.

Suggested scale (Tailwind classes):

| Purpose         | Class                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| Hero            | `text-[2.6rem] sm:text-6xl lg:text-[4.25rem] leading-[1.04] tracking-[-0.035em]` |
| Section heading | `text-3xl leading-tight tracking-[-0.03em]`                                      |
| Card heading    | `text-xl tracking-[-0.02em]`                                                     |
| Body            | `text-sm sm:text-base leading-relaxed`                                           |
| Eyebrow         | `eyebrow` utility: mono 11px, `0.18em`, uppercase, bone-500                      |

## Layout and spacing

- Content width: `max-w-6xl` (72rem) with `px-5` on mobile and `sm:px-8`.
- Section rhythm: `py-16` to `py-20`; hero `pt-20`–`lg:pt-28`.
- Grid gaps use hairlines: `gap-px bg-line` with child `bg-ink-950` produces 1px dividers without
  double borders.
- Header height: `h-16`. Footer is a two-column band on `md` and stacks below.
- Corners are square. Radius is `0` unless a control is a circle (status dot, icon button).

## Frame language

- `hairline` utility: `1px solid var(--color-line)`. Used for the header/footer rules and inputs.
- `corner-frame` utility: draws only four L-shaped corners with background gradients; no full
  border. Use it for hero panels, status callouts, and empty states. Inner padding is the caller's
  responsibility (`p-6 sm:p-8`).
- Nested frames are avoided. A corner frame inside a bordered section is acceptable only when the
  inner surface is `bg-ink-900`.
- Divider stacks use `divide-y divide-line` on a `border-y border-line` list.
- No shadows, no backdrop blur, no glass effects.

## Controls

- Primary action: `bg-bone-50 text-ink-950`, square, uppercase mono 11px, `h-11`, `px-6`.
- Secondary action: transparent with `border-line-strong`, same typography.
- Hover shifts only color and border (`bg-bone-100`, `border-bone-500`). No scale or translate.
- Focus: global `:focus-visible` outline is 1px bone-50 with 3px offset. Do not remove it.
- Disabled: `border-line text-bone-500`, no opacity tricks.
- Inputs (future): `bg-ink-900 border border-line px-3 h-11 font-mono text-sm`, focus border
  `line-strong` plus the global outline. Labels sit above, mono uppercase 10px.

## Status language

| State              | Presentation                                                 |
| ------------------ | ------------------------------------------------------------ |
| Scaffold / unknown | bone-300 dot, `scaffold`, bone-500 text                      |
| Operational        | bone-50 dot, explicit component name and timestamp           |
| Degraded           | bone-300 dot with text `degraded`; never rely on color alone |
| Offline            | bone-500 dot with text `offline`                             |

Dots are `size-1.5 rounded-full`; text is always present. The landing page deliberately uses the
scaffold label.

## Motion

- Default duration 120–180ms, easing `ease-out`. Only color, border-color, and opacity animate.
- No entrance animations, parallax, counters, or loading shimmer.
- Respect `prefers-reduced-motion`: future non-essential motion must be disabled by media query.

## Responsive breakpoints

Tailwind defaults, used as follows:

| Breakpoint | Width    | Behaviour                                                                                        |
| ---------- | -------- | ------------------------------------------------------------------------------------------------ |
| base       | `<640px` | Single column, nav links hidden, hero panel below copy, repository descriptions wrap below names |
| `sm`       | `640px`  | Header nav appears, section padding increases, two-column card grid where useful                 |
| `md`       | `768px`  | Status label appears in header, footer becomes two columns                                       |
| `lg`       | `1024px` | Hero becomes 1.15fr/0.85fr, three-column feature grid, repository split layout                   |
| `xl`       | `1280px` | No additional layout changes; content stays capped at `max-w-6xl`                                |

Touch targets are at least 44px high. Tables (future) become horizontally scrollable below `md`
rather than dropping columns.

## Accessibility

- Contrast: bone-50 on ink-950 is the primary pairing; bone-300 on ink-950 is the minimum for body
  copy. Do not use bone-500 for essential copy.
- All images that are not the product mark use empty `alt`; the hero mark uses `alt="Glyph Pool
  mark"`, decorative repeats use `alt=""`.
- External links open a new tab and carry `rel="noreferrer"`.
- Every page has one `h1`; section headings step through `h2`/`h3` without skipping levels.
- Status is never color-only; the dot has `aria-hidden="true"` and adjacent text.
- Keyboard order follows DOM order; the layout provides a skip link.

## Page map

- `/` — implemented landing: mission, three architecture notes, repository index, scaffold state.
- `/login`, `/register` — auth forms with Turnstile; see [PAGES.md](PAGES.md).
- `/dashboard` — session overview and epoch context.
- `/miners` — miner fleet and session state.
- `/payouts` — balances and payout receipts.
- `/protocol` — GPP/1 summary and links to the canonical spec.
- `/status` — pool-reported component status.

404/500 use SvelteKit's default error surface until a styled `+error.svelte` is added.
