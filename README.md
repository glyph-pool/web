# Glyph Pool web

Public web front end for Glyph Pool, a community mining pool for Qubic L1.

Status: **early access**. The landing page, username registration/sign-in, and the authenticated
app shell are implemented. Miners, payouts, protocol docs, and status pages are specified in
[`docs/PAGES.md`](docs/PAGES.md); product surfaces without a pool API contract show an honest empty
state. There are no live metrics, no fake data, and no mining flows in this repository.

## Stack

- Bun 1.4.x
- Next.js 16 App Router, React 19, TypeScript strict
- Tailwind CSS 4 through the Turbopack CSS loader
- Fontsource: Instrument Sans and Geist Mono
- shadcn (radix-nova) primitives on `radix-ui`
- better-auth 1.7 React client for username and password accounts (the pool owns the server)
- GSAP for the restrained hero entrance and scroll reveals
- three.js `HeroScene` for the marketing stage, with a still fallback
- OpenNext Cloudflare adapter for Workers, Next standalone output for Docker
- ESLint, TypeScript, commitlint, lefthook

## Boundaries

- Browser auth calls same-origin `/api/*`; the Next route handler proxies to `API_ORIGIN`. Server
  components call the pool API directly with the forwarded cookie.
- No database, Redis, scorer, mining provider, or Qubic node access.
- No wallet keys, seed phrases, provider tokens, or Turnstile secrets in this repository.
- The protocol is a specification in `glyph-pool/protocol`, not an npm package.
- Public read-only network data arrives through the pool; the web does not call the Glyph API
  directly.

## Layout

```text
src/
  app/
    layout.tsx              dark document shell, fonts, toast host
    globals.css             tokens, type, layout and motion utilities
    (marketing)/            landing, protocol, download; header and footer
    (auth)/                 login, register; dark single column
    (app)/                  top-nav shell; dashboard, rigs, payouts, settings
    api/[...path]/          same-origin pool API proxy
  components/
    brand-mark.tsx          original Glyph mark plus wordmark
    site-header.tsx         marketing header with session-aware account actions
    site-footer.tsx         product, account and status footer
    marketing-motion.tsx    GSAP entrance and scroll reveals
    app/                    top-nav shell, navigation, account menu
    features/               app data, ledger and miner UI (owned by the app slice)
    three/                  HeroScene and scene module (owned by the scene slice)
    ui/                     shadcn primitives
  lib/
    auth/                   form rules, error copy, sign-out
    auth-client.ts          one better-auth React client
    session.ts              server session guard
    three/                  scene engine and shaders
public/
  brand/                    Glyph mark, dark and light
  favicon*                  Glyph favicon and touch icons
  models/                   HeroScene GLB and stills
  manifest.webmanifest      Web app manifest
docs/                       design, pages, data, auth, Cloudflare decisions
```

## Commands

```sh
bun install
bun run dev              # http://localhost:3000
bun run build            # Next production build
bun run start            # serve the production build on :3000
bun run typecheck        # tsc --noEmit
bun run lint             # eslint
bun run build:cloudflare # OpenNext build for Workers
bun run preview:cloudflare
bun run deploy:cloudflare
```

Git hooks are not installed automatically. Run `bunx lefthook install` once after the repository is
initialized. Commit messages follow `action(scope): lowercase subject` and are checked by
commitlint.

## Environment

Copy `.env.example` to `.env` for local development.

| Variable                          | Required | Scope       | Purpose                                        |
| --------------------------------- | -------- | ----------- | ---------------------------------------------- |
| `API_ORIGIN`                      | Yes      | Server      | Private pool API origin for the `/api/*` proxy |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`  | Auth     | Build       | Cloudflare Turnstile site key                  |
| `PORT`                            | No       | Server      | Listen port, default `3000`                    |
| `HOSTNAME`                        | No       | Server      | Listen host, default `0.0.0.0`                 |

Browser auth is same-origin `/api/*`; there is no public API base URL. The route handler maps
`/api/auth/*` to the pool unchanged and `/api/v1/*` to `/v1/*`.

`NEXT_PUBLIC_*` values are compiled into the client bundle. Never put a secret behind that prefix.

## Docker

The multi-stage Dockerfile builds with Bun and runs the Next standalone server as a non-root user on
port 3000 with a healthcheck against `/`.

```sh
docker build -t glyph-pool-web \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY= \
  .
docker run --rm -p 3000:3000 \
  -e API_ORIGIN=http://host.docker.internal:4000 \
  glyph-pool-web
```

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` is compiled into the bundle, so it is a build argument, not a
runtime secret. `API_ORIGIN`, `PORT`, and `HOSTNAME` are runtime configuration.

## Cloudflare

The canonical deployment is a Cloudflare Worker built through OpenNext. `wrangler.jsonc` is the
source of truth:

```sh
bun run build:cloudflare
bunx wrangler deploy
```

Cookie domain, cache rules, WAF and rate limits, Turnstile, R2, and Tunnel are documented in
[`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md).

## Documentation

- [`docs/PAGES.md`](docs/PAGES.md): route map and page responsibilities
- [`docs/DESIGN.md`](docs/DESIGN.md): near-black system, tokens, typography, motion
- [`docs/DATA.md`](docs/DATA.md): pool API access, server components, caching
- [`docs/AUTH.md`](docs/AUTH.md): same-origin better-auth client, cookies, proxy, synthetic email
- [`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md): Workers, OpenNext, cache, WAF, R2, Tunnel

## License

Apache-2.0. See [`LICENSE`](LICENSE).
