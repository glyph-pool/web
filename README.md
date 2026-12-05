# Glyph Pool web

Public marketing and pool-status site for [Glyph Pool](https://github.com/glyph-pool), a Qubic mining pool. Static build — no backend.

## Stack

- Vite 8 + React 19 + TypeScript
- Plain CSS with custom properties (`src/styles.css`)
- No external fonts, analytics, or runtime UI libraries

## Development

```sh
npm ci
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # writes dist/
npm run preview
```

The live pool strip calls `GET /api/v1/pool/summary` on the same origin. If the endpoint is unreachable, malformed, or slow, the strip shows clearly badged demo values instead of guessing live numbers.

Accepted summary fields (flat or under `data` / `pool`):

| Display | Keys |
| --- | --- |
| Epoch | `epoch`, `currentEpoch` |
| Workers | `workers`, `workerCount`, `activeWorkers` |
| Leases | `leases`, `leaseCount`, `activeLeases` |
| Verified candidates | `verifiedCandidates`, `verified_candidate_count` |
| Seats / target | `seats` (number or `{ filled, target }`), `seatsTarget` |

Seats target defaults to 225 when the API omits it.

## Container

```sh
docker build -t glyph-pool/web .
docker run --rm -p 8080:8080 glyph-pool/web
```

Multi-stage build: Node compiles the static bundle, Caddy serves `/srv` on port 8080 with SPA fallback and long-lived asset caching.

## CI/CD

`.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, and `npm run build` on every pull request and push to `main`.

On `main` it also:

1. builds and pushes `ghcr.io/glyph-pool/web:latest` and `ghcr.io/glyph-pool/web:<sha>`;
2. logs the deploy host into GHCR using `GITHUB_TOKEN` over stdin, then runs `./scripts/deploy.sh web <sha>` in `/opt/glyph-pool/app`.

Required repository secrets: `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`.

## Layout

```
src/components/   page sections and shared UI
src/hooks/        pool summary fetch with demo fallback
src/lib/          formatting helpers
src/styles.css    design system and layout
Caddyfile         static serving / SPA fallback
Dockerfile        build + runtime image
```
