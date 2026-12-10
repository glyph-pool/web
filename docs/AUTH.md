# Authentication

Status: implemented for the browser auth slice. The pool owns the better-auth server instance; this
repository owns the browser client, the auth forms, the server session guard, and the same-origin
`/api/*` proxy. Mining uses rig tokens and does not involve this repository.

## Split of responsibility

| Concern                                  | Owner                |
| ---------------------------------------- | -------------------- |
| User records, password hashing, sessions | `pool` (better-auth) |
| Cookie issuance, admin plugin, captcha   | `pool`               |
| Browser client, login/register UI, guard | `web`                |
| `/api/*` same-origin proxy               | `web`                |

The web has no `BETTER_AUTH_SECRET`, no database URL, and no session table. It never imports the
better-auth server API.

## One topology

```text
browser -> https://pool.glyphq.org/api/*
             |  Next route handler proxies server-side
             v
         API_ORIGIN (https://api.pool.glyphq.org)
             /api/auth/*  -> unchanged (better-auth)
             /api/v1/*    -> /v1/*
```

- The browser auth client is same-origin. It has no `baseURL` override, so better-auth resolves the
  current window origin and posts to `/api/auth/*`.
- `API_ORIGIN` is server-only. It is not a `NEXT_PUBLIC_` variable.
- There is no cross-origin cookie dependency. The session cookie is host-only for the web origin.
  The browser never reads the HttpOnly cookie.
- Server components call `API_ORIGIN` directly with the forwarded `cookie` header.
- The proxy strips `set-auth-token` from upstream responses as defense in depth. The pool no longer
  issues a bearer session token at all.

## Client configuration (web)

`src/lib/auth-client.ts` creates the single shared client:

```ts
import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [usernameClient()],
  fetchOptions: { credentials: "include" },
});
```

- Browser auth uses same-origin `/api/*`; do not add a cross-origin `baseURL`.
- `usernameClient()` mirrors the pool's username plugin.
- There is no `bearerClient` or `captchaClient` plugin in better-auth 1.7.
- Do not create a second client in a component. One module-level client is shared through imports.
- `/login` and `/register` use this client; `SiteHeader` uses its `useSession()` hook for the
  session-aware header. Username, password, and synthetic-email validation live in
  `src/lib/auth/credentials.ts`. Error copy lives in `src/lib/auth/errors.ts`.
- Forms mirror the pool policy for immediate feedback: lowercase usernames of 3 to 24 characters of
  `[a-z0-9_]`, passwords 12 to 128 characters. Reserved usernames, immutability, and uniqueness are
  enforced by the pool; its errors are shown verbatim.

## Sign-in

```ts
await authClient.signIn.username({ username, password });
```

- Endpoint: `POST /api/auth/sign-in/username`.
- One generic failure message for invalid username/password.
- On success the API returns `Set-Cookie`; the browser stores it because the request is credentialed
  and same-origin.
- Redirect only to a relative path that starts with a single `/`; reject `//host` and absolute URLs.
  `safeRedirectPath` in `src/lib/auth/credentials.ts` enforces this, with `/dashboard` as the
  fallback for `/login?redirectTo=…`.

## Registration and the synthetic email

better-auth requires an `email` field. Glyph Pool accounts are username-first, so the web sends a
deterministic, non-routable address for compatibility:

```ts
const email = syntheticEmail(username); // <username>@id.glyph-pool.invalid
await authClient.signUp.email({ username, name: username, email, password });
```

The pool ignores any client-supplied email and derives the same canonical address server-side from
the normalized username. `/register` submits the normalized username and keeps the typed form as
`displayUsername`. Usernames are immutable.

- `.invalid` is reserved by RFC 2606 and can never receive mail.
- No verification email is sent; password reset by email is impossible. Recovery is administrative.
- Do not display the address as contact information or ask the user for an email.
- With Turnstile enabled, sign-up consumes the single-use token and `autoSignIn` issues the cookie;
  the page confirms the session with `getSession()` instead of replaying the spent token.

## Session validation

`src/lib/session.ts` forwards the incoming `cookie` header to the pool:

```ts
const response = await fetch(`${API_ORIGIN}/api/auth/get-session`, {
  headers: { cookie: cookieHeader },
  cache: "no-store",
  signal: AbortSignal.timeout(5_000),
});
```

- `requirePoolSession()` redirects to `/login?redirectTo=…` when no user is present.
- The app layout is the primary guard. Feature pages may call the same function with a more specific
  redirect target.
- A missing session redirects; a rejected API call is treated as no session. The web does not decode
  or verify the session cookie.
- The guard is server-side. Hiding navigation is presentation only.
- Never decode or verify the session cookie in the web process; the pool owns session records.

## Proxy mapping

`src/app/api/[...path]/route.ts` is the explicit mapping:

| Browser request | Pool request                 |
| --------------- | ---------------------------- |
| `/api/auth/*`   | `/api/auth/*`                |
| `/api/v1/*`     | `/v1/*`                      |
| other paths     | unchanged (upstream rejects) |

Query strings are preserved. Hop-by-hop and body-length headers are removed in both directions,
`cache-control: no-store` is forced, and `set-auth-token` is deleted from the response. The route
handler is dynamic and forwards every method used by the app.

## Turnstile

- Site key: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (safe to expose, build-time).
- Secret: `TURNSTILE_SECRET_KEY` in the pool only.
- `src/components/turnstile.tsx` renders on `/register` only when the site key is non-empty. It
  loads Cloudflare's explicit-render script once, mounts the dark widget, and resets the challenge
  after a submit.
- Without a site key, the form submits no captcha header. The pool enables its captcha plugin only
  when it has a coherent secret/site-key pair (or an explicit production opt-out).
- Token lifetime is single-use and short; forward it as `x-captcha-response`.
- Local development may use Cloudflare's published test keys; production keys are deployment
  secrets and do not belong in this repository.

## Sign-out and revocation

- Browser: `authClient.signOut()` (`POST /api/auth/sign-out`), then redirect to `/`.
- `src/lib/auth/sign-out.ts` returns an error message on failure; the header and app menu show a
  toast instead of pretending the user signed out.
- The pool deletes the server session row and expires the cookie.

## Admin

The pool configures the admin plugin with admin routes under `/api/auth/admin/*` and `/v1/admin/*`.
The app shell shows the Operations link only when the session role is `admin`. Any admin route
requires a server-side role check against the pool; hiding a link is not authorization. Admin
bootstrap is by immutable user ID in the pool, never by username.

## Environment

| Variable                         | Scope  | Purpose                              |
| -------------------------------- | ------ | ------------------------------------ |
| `API_ORIGIN`                     | Server | Private pool API origin              |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Build  | Public Turnstile site key            |

The Turnstile secret, pool API token, database URL, and session secret live in the pool deployment.
