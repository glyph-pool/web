# Glyph Pool web

Public web front end for Glyph Pool, a community mining pool for Qubic L1.

Status: **early access**. The landing page, username registration/sign-in, and the authenticated
dashboard are implemented. Miners, payouts, protocol docs, and status pages are specified in
[`docs/PAGES.md`](docs/PAGES.md) but are not implemented. There are no live metrics, no fake data,
and no mining flows in this repository.

## Stack

- Bun 1.4.x
- SvelteKit 2 + Svelte 5 (runes), TypeScript strict
- Tailwind CSS 4 via `@tailwindcss/vite`
- Fontsource: Space Grotesk, Geist, Geist Mono
- `@sveltejs/adapter-cloudflare` for production; `@sveltejs/adapter-node` behind `ADAPTER=node` for Docker
- Biome 2, Vitest 3, commitlint + lefthook
- better-auth 1.7 client for username + password accounts (the pool owns the server)

## Boundaries

- Browser auth calls same-origin `/api/*`; the web Worker proxies to `API_ORIGIN`. Server loads call
  the pool API directly. No database, Redis, scorer, mining provider, or Qubic node access.
- No wallet keys, seed phrases, provider tokens, or Turnstile secrets in this repo.
- The protocol is a specification in `glyph-pool/protocol`, not an npm package.
- Public read-only network data arrives through the pool; the web does not call the Glyph API
  directly.

## Layout

```text
src/
  app.css                 Tailwind 4 theme, base styles, corner-frame utilities
  app.html                Document shell
  app.d.ts                App namespace types
  lib/
    api/                  Pool API client (empty)
    auth/                 better-auth client and guards (empty)
    components/           Shared Svelte components (empty)
    config/               Runtime/config helpers (empty)
    format/               Number, time, hash formatting (empty)
    stores/               Client state (empty)
  routes/
    +layout.svelte        Header, main slot, footer
    +page.svelte          Landing page
static/
  brand/                  Glyph mark, dark and light
  favicon*                Glyph favicon and touch icons
  manifest.webmanifest    Web app manifest
docs/                     Pages, design, data, auth, Cloudflare decisions
```

Empty `src/lib/*` directories carry `.gitkeep` so the intended structure survives the first commit.

## Commands

```sh
bun install              # install dependencies
bun run dev              # http://localhost:3000
bun run build            # adapter-cloudflare output in .svelte-kit/cloudflare/
bun run build:node       # adapter-node output in build/ (Docker)
bun run preview          # preview the Node build
bun run start            # run build/index.js (after build:node)
bun run check            # svelte-check
bun run lint             # biome check .
bun run lint:fix         # biome check --write .
bun run test             # vitest run (no tests yet)
```

Git hooks are not installed automatically. Run `bunx lefthook install` once after the repository is
initialized. Commit messages follow `action(scope): lowercase subject` and are checked by
commitlint.

## Environment

Copy `.env.example` to `.env` for local development.

| Variable                    | Required   | Scope  | Purpose                                               |
| --------------------------- | ---------- | ------ | ----------------------------------------------------- |
| `API_ORIGIN`                | Yes        | Server | Private pool API origin for the `/api/*` proxy        |
| `PUBLIC_TURNSTILE_SITE_KEY` | Auth pages | Public | Cloudflare Turnstile site key                         |
| `ORIGIN`                    | Production | Server | adapter-node public origin                            |
| `PORT`                      | No         | Server | Listen port, default `3000`                           |
| `HOST`                      | No         | Server | Listen host, default `0.0.0.0`                        |
| `ADAPTER`                   | No         | Build  | `node` selects the Docker adapter; default is Workers |

Browser auth is same-origin `/api/*`; there is no public API base URL. The SvelteKit route maps
`/api/auth/*` to the pool unchanged and `/api/v1/*` to `/v1/*`.

`PUBLIC_*` values are compiled into the client bundle. Never put a secret behind that prefix.

## Docker

The multi-stage Dockerfile builds with Bun and runs the adapter-node server as a non-root user on
port 3000, with a healthcheck against `/`. Compose configuration lives in `glyph-pool/infra` and
references this directory as a build context.

```sh
docker build -t glyph-pool-web .
docker run --rm -p 3000:3000 \
  -e ORIGIN=http://localhost:3000 \
  -e API_ORIGIN=http://host.docker.internal:4000 \
  glyph-pool-web
```

`PUBLIC_*` values are compiled into the bundle, so they are build args, not runtime secrets. Never
pass a secret as a build arg; Docker build history retains it. adapter-node runtime configuration
is `ORIGIN`, `API_ORIGIN`, `PORT`, and `HOST`; `API_ORIGIN` must never be exposed to the browser.

## Cloudflare

The canonical deployment is the Cloudflare Worker. The Docker image is for local Compose and
production-mode smoke tests. Workers configuration lives in `wrangler.jsonc`:

```sh
bun run build:cloudflare
bunx wrangler deploy
```

Cookie domain, cache rules, WAF/rate limits, Turnstile, R2, and Tunnel are documented in
[`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md).

## Documentation

- [`docs/PAGES.md`](docs/PAGES.md) — route map and page responsibilities
- [`docs/DESIGN.md`](docs/DESIGN.md) — graphite brand system, tokens, typography, frames
- [`docs/DATA.md`](docs/DATA.md) — pool API access, server loads, caching
- [`docs/AUTH.md`](docs/AUTH.md) — same-origin better-auth client, cookies, proxy, synthetic email
- [`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md) — Workers/Pages, cache, WAF, R2, Tunnel

## License

Apache-2.0. See [`LICENSE`](LICENSE).
