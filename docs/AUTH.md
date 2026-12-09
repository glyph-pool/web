# Authentication

Status: scaffold. No auth route, form, session guard, or client is implemented yet. The pool owns
the better-auth server instance; this repository owns only the browser client and the guards.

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
    captcha({ provider: 'cloudflare-turnstile', secretKey: TURNSTILE_SECRET_KEY }),
  ],
});
```

The web does not duplicate these settings. If the API host or cookie domain changes, the web only
needs `PUBLIC_API_BASE_URL` updated.

## Client configuration (web, planned)

Target file: `src/lib/auth/client.ts`. It is not created in this scaffold; `src/lib/auth/.gitkeep`
reserves the directory.

```ts
import { createAuthClient } from 'better-auth/svelte';
import { adminClient, usernameClient } from 'better-auth/client/plugins';
import { PUBLIC_API_BASE_URL } from '$env/static/public';

export const authClient = createAuthClient({
  baseURL: PUBLIC_API_BASE_URL,
  plugins: [usernameClient(), adminClient()],
  fetchOptions: {
    credentials: 'include',
  },
});
```

- `createAuthClient` comes from the Svelte integration, not the vanilla entry point.
- `usernameClient()` must mirror the server's `displayUsername` setting. The pool's username plugin
  is the source of truth; use the default unless the pool documents otherwise.
- `adminClient()` is only needed if an admin surface is added. It does not grant access; the pool
  enforces roles.
- There is no `bearerClient` or `captchaClient` plugin in better-auth 1.7. Bearer is a server
  plugin; captcha is a request header consumed by the server plugin.
- Do not create a second client in a component. One module-level client is shared through imports.

## Sign-in

```ts
await authClient.signIn.username({
  username,
  password,
  fetchOptions: {
    headers: { 'x-captcha-response': turnstileToken },
  },
});
```

- Endpoint: `POST /api/auth/sign-in/username`.
- One generic failure message for invalid username/password and captcha failure. Do not reveal which
  field failed.
- On success the API returns `Set-Cookie`; the browser stores it because the request is credentialed.
- Redirect only to a relative path that starts with a single `/`; reject `//host` and absolute URLs.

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
  fetchOptions: {
    headers: { 'x-captcha-response': turnstileToken },
  },
});
```

The pool derives or validates the same canonical address server-side; a client cannot register under
an arbitrary email. Caveats:

- `.invalid` is reserved by RFC 2606 and can never receive mail.
- No verification email is sent, and password reset by email is impossible. Recovery is an
  administrative action.
- The address is an implementation detail. Do not display it as contact information or ask the user
  for an email.
- Usernames are the login identity. If usernames become mutable, either keep the synthetic email
  immutable and stop deriving it from the current username, or add a server-side migration; never
  let the two drift silently.

## Session validation

Server loads forward the incoming `cookie` header to the pool:

```ts
const response = await fetch(`${PUBLIC_API_BASE_URL}/api/auth/get-session`, {
  headers: { cookie: request.headers.get('cookie') ?? '' },
  signal: AbortSignal.timeout(5_000),
});
const session = response.ok ? await response.json() : null;
if (!session) redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
```

- `GET /api/auth/get-session` returns the session or `null`; treat a `500` as unavailable, not as
  logged out, to avoid a redirect loop during an API outage.
- Guards live in `+layout.server.ts` or `+page.server.ts`. Client-side hiding of navigation is not a
  guard.
- `src/lib/auth/guard.ts` is the planned shared helper. Keep the redirect sanitizer there.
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
- Widget is required on `/login` and `/register`. Render it explicitly; do not auto-solve.
- Token lifetime is single-use and short; reset the widget after any failed submit.
- Forward the token as `x-captcha-response`. The pool's captcha plugin validates it before the auth
  handler runs.
- CSP must allow `https://challenges.cloudflare.com` for script, frame, and connect sources.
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
