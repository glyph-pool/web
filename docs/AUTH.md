# Authentication

Status: implemented for the local auth vertical slice. The pool owns the better-auth server
instance; this repository owns the browser client, the auth forms, and the server session guard.
Mining sessions, payouts, and admin surfaces are still out of scope.

## Split of responsibility

| Concern                                                            | Owner                 |
| ------------------------------------------------------------------ | --------------------- |
| User records, password hashing, sessions                           | `pool` (better-auth)  |
| Cookie issuance, bearer plugin, admin plugin, captcha verification | `pool`                |
| Browser client, login/register UI, session-aware loads             | `web`                 |
| TUI token storage                                                  | `miner` (Bun secrets) |

The web has no `BETTER_AUTH_SECRET`, no database URL, and no session table. It never imports the
better-auth server API.

## Server configuration (pool, for reference)

The pool is expected to configure:

```ts
betterAuth({
  baseURL: 'https://api.pool.glyphq.org',
  trustedOrigins: ['https://pool.glyphq.org'],
  advanced: {
    cookiePrefix: 'glyph',
    // Empty in local development; `.pool.glyphq.org` in production.
    crossSubDomainCookies: { enabled: true, domain: '.pool.glyphq.org' },
  },
  plugins: [
    username(),
    bearer(),
    admin(),
    // Browser sign-up only; TUI sign-in must not require a browser challenge.
    captcha({
      provider: 'cloudflare-turnstile',
      endpoints: ['/sign-up/email'],
      secretKey: TURNSTILE_SECRET_KEY,
    }),
  ],
});
```

The web does not duplicate these settings. If the API host or cookie domain changes, update the
server-only `API_ORIGIN`; `PUBLIC_API_BASE_URL` stays the same-origin web URL.

## Client configuration (web)

`src/lib/auth/client.ts` creates the single shared client:

```ts
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { createAuthClient } from 'better-auth/svelte';
import { usernameClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL: PUBLIC_API_BASE_URL,
  plugins: [usernameClient()],
  fetchOptions: {
    credentials: 'include',
  },
});
```

- Browser auth uses same-origin `/api/*`; `PUBLIC_API_BASE_URL` is `https://pool.glyphq.org` in
  production. The web Worker proxies to `API_ORIGIN`; server guards call `API_ORIGIN` directly.
- `createAuthClient` comes from the Svelte integration, not the vanilla entry point.
- `usernameClient()` mirrors the pool's default `displayUsername` setting. The pool's username
  plugin is the source of truth; use the default unless the pool documents otherwise.
- There is no `bearerClient` or `captchaClient` plugin in better-auth 1.7. Bearer is a server
  plugin; captcha is a request header consumed by the server plugin.
- Do not create a second client in a component. One module-level client is shared through imports.
- `/login` and `/register` use this client; `src/routes/+layout.svelte` uses its `useSession()`
  atom for the session-aware header. Username, password, and synthetic-email validation live in
  `src/lib/auth/credentials.ts` with unit tests; error copy lives in `src/lib/auth/errors.ts`.
- The forms mirror the pool's current policy for immediate feedback: usernames are normalized to
  lowercase and limited to 3–24 characters of `[a-z0-9_]`, and passwords to 12–128 characters.
  Reserved usernames and uniqueness are enforced by the pool; their errors are shown verbatim.

## Sign-in

```ts
await authClient.signIn.username({
  username,
  password,
});
```

- Endpoint: `POST /api/auth/sign-in/username`.
- One generic failure message for invalid username/password. Do not reveal which field failed.
- On success the API returns `Set-Cookie`; the browser stores it because the request is credentialed.
- Redirect only to a relative path that starts with a single `/`; reject `//host` and absolute URLs.
  `safeRedirectPath` in `src/lib/auth/credentials.ts` enforces this, with `/dashboard` as the
  fallback for `/login?redirectTo=…`.

## Registration and the synthetic email

better-auth's email provider requires an `email` field. Glyph Pool accounts are username-first, so
the web sends a deterministic, non-routable address:

```ts
const email = `${username}@id.glyph-pool.invalid`;

await authClient.signUp.email({
  username,
  name: username,
  email,
  password,
});
```

The pool derives or validates the same canonical address server-side; a client cannot register under
an arbitrary email. `/register` submits the username in normalized form, keeps the typed form as
`displayUsername`, and then establishes the session:

- With Turnstile enabled, the sign-up request consumes the single-use token and the pool's
  `autoSignIn` issues the session cookie. The page confirms that session with `getSession()` rather
  than replaying the spent token on `/sign-in/username`.
- Without Turnstile, the page performs an explicit `signIn.username` after sign-up.

Either way it redirects to `/dashboard` only after a session exists. Caveats:

- `.invalid` is reserved by RFC 2606 and can never receive mail.
- No verification email is sent, and password reset by email is impossible. Recovery is an
  administrative action.
- The address is an implementation detail. Do not display it as contact information or ask the user
  for an email.
- Usernames are the login identity. If usernames become mutable, either keep the synthetic email
  immutable and stop deriving it from the current username, or add a server-side migration; never
  let the two drift silently.

## Session validation

`src/routes/dashboard/+page.server.ts` forwards the incoming `cookie` header to the pool:

```ts
const response = await fetch(`${env.API_ORIGIN}/api/auth/get-session`, {
  headers: { cookie: request.headers.get('cookie') ?? '' },
  signal: AbortSignal.timeout(5_000),
});
```

- `GET /api/auth/get-session` returns the session or `null`; the dashboard redirects to
  `/login?redirectTo=%2Fdashboard` when either one is absent.
- A network failure, timeout, or non-`2xx`/`401`/`403` response is rendered as an explicit pool API
  error. An outage never looks like a successful logout and does not silently redirect.
- The guard is server-side. The session-aware header is a convenience; hiding navigation is not
  authorization.
- Never decode or verify the session cookie in the web process; the pool owns session records and
  signing.

## Cookie vs bearer

| Client      | Credential              | Transport                                                 |
| ----------- | ----------------------- | --------------------------------------------------------- |
| Web browser | HttpOnly session cookie | Same-site credentialed `fetch` and SvelteKit server loads |
| TUI miner   | Bearer token            | `Authorization: Bearer <token>`                           |

Cookie properties in production: `Domain=.pool.glyphq.org`, `Path=/`, `Secure`, `HttpOnly`,
`SameSite=Lax`. `pool.glyphq.org` and `api.pool.glyphq.org` are same-site, so Lax cookies are sent
on credentialed XHR even though the request is cross-origin. The API must return
`Access-Control-Allow-Origin: https://pool.glyphq.org` and
`Access-Control-Allow-Credentials: true`; a wildcard origin is invalid with credentials.

TUI flow:

1. `POST /api/auth/sign-in/username` without a browser.
2. Read the `set-auth-token` response header from the bearer plugin.
3. Store it with `Bun.secrets`, keyed to the pool host; never in a project file.
4. Send `Authorization: Bearer <token>` on every API call and on the WebSocket handshake.

The browser must never put a session token in `localStorage` or `sessionStorage`. WebSocket auth
for miners is handled by the TUI, not by this site.

## Turnstile

- Site key: `PUBLIC_TURNSTILE_SITE_KEY` (safe to expose).
- Secret: `TURNSTILE_SECRET_KEY` in the pool only.
- The widget renders on `/register` only when `PUBLIC_TURNSTILE_SITE_KEY` is non-empty. Sign-in is
  username/password only so the TUI can authenticate and is protected by edge rate limits. With no
  site key, the registration form submits no captcha header; the pool only enables its captcha
  plugin when it has a secret. There is no placeholder or auto-solved widget.
- `src/lib/components/Turnstile.svelte` loads Cloudflare's explicit-render script once and mounts
  the widget with the dark theme. It is reset after any failed submit so the next attempt gets a
  fresh token.
- Token lifetime is single-use and short; forward it as `x-captcha-response`. The pool's captcha
  plugin validates it before the auth handler runs.
- CSP must allow `https://challenges.cloudflare.com` for script, frame, and connect sources when a
  CSP is added.
- Local development may use Cloudflare's published test keys; production keys are deployment
  secrets and do not belong in this repository.

## Sign-out and session revocation

- Browser: `authClient.signOut()` (`POST /api/auth/sign-out`), then redirect to `/`.
- TUI: `DELETE /v1/me/sessions/{id}` revokes a specific session; the same session list is exposed at
  `GET /v1/me/sessions`.
- Clear any client-side session store after sign-out. Do not keep the previous user's data in a
  module-level cache.

## Admin

The admin plugin is configured in the pool, with admin routes under `/api/auth/admin/*` and
`/v1/admin/*`. No admin UI is scaffolded here. Any future admin route requires a server-side role
check against the pool; hiding a link is not authorization.
