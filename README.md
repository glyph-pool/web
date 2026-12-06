# Glyph Pool web

Public site and operator console for Glyph Pool. Next.js App Router, TypeScript, Node runtime.

## Stack

- Next.js 16 (App Router, standalone output)
- Elysia mounted in `app/api/app/[...path]/route.ts` for same-origin app APIs
- TanStack Query v5 for pool, inventory, governance and release data
- BetterAuth React client against the existing `/api/auth` service
- shadcn/ui components on a custom monochrome token system
- IBM Plex Sans / IBM Plex Mono via `next/font`
- GSAP for the landing reveal and rail scroll progress
- Framer Motion for auth, page and dialog transitions
- `@lucasmarkes/hairline/react` for the hub figure

## Development

```sh
npm ci
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
npm start
```

The browser calls `/api/app/*`. The Next server proxies to internal services:

| Variable | Default | Used for |
| --- | --- | --- |
| `GLYPH_GATEWAY_URL` | `http://gateway:8080` | `GET /v1/pool/summary` |
| `GLYPH_INDEXER_URL` | `http://indexer:8080` | `GET /v1/indexer/inventory` |
| `GLYPH_VERIFIER_URL` | `http://verifier:8080` | `GET /metrics` for rejection reasons |
| `GLYPH_GOVERNANCE_URL` | `http://governance:8080` | proposals, tally, ballot |
| `GLYPH_AUTH_ORIGIN` | `http://auth:8080` | local `/api/auth/*` proxy |
| `NEXT_PUBLIC_APP_URL` | `https://pool.glyphq.org` | metadata base |
| `GITHUB_TOKEN` | unset | optional release API rate limit |

In production Caddy routes `/api/auth/*` and `/api/v1/*` directly to their services before requests reach this container. The app API also works as a standalone deployment with those variables set.

## Routes

- `/` — pool state, protocol, PPLNS, fees, governance, quickstart
- `/download` — stable Linux, Windows and HiveOS links; checksums; network notes
- `/login`, `/signup` — BetterAuth username/password and social sign-in
- `/dashboard` — session-gated pool health, candidate activity, inventory, proposals and advisory ballot
- `/onboarding` — worker token registration and miner setup
- `/api/app/health` — Elysia smoke endpoint
- `/download/miner/:platform` — resolves the current release asset (raw executable preferred, archive fallback) and redirects; Caddy proxies the stable paths here

## Truth labels

Pool data is labelled `Live`, `Stale`, `Demo`, `Connecting` or `Unavailable` from the gateway response. A stale snapshot carries its age and last success time. A failed upstream is reported as unavailable; counters are never fabricated. Seats are shown as unknown unless the gateway reports `seats.known` and a numeric `active` value.

Candidate activity is derived server-side from the gateway's cumulative `candidates_accepted`/`candidates_rejected` counters and the verifier's per-reason counters. Rates need at least 30 seconds of observed samples, are capped to a one-hour window, and are withheld as unavailable rather than shown as zero when a service or counter is missing. The panel shows the observed window and sample time with every rate.

## Container

```sh
docker build -t glyph-pool/web .
docker run --rm -p 3000:3000 glyph-pool/web
```

The image is a multi-stage Next standalone build. It runs as a non-root user on port 3000. Compose sets service URLs and Caddy proxies `web:3000`.

## CI

`.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck` and `npm run build`, then publishes the image on `main` and invokes `scripts/deploy.sh web <sha>`.
