/**
 * Production session cookies use the `__Secure-` prefix because they are set
 * over HTTPS on pool.glyphq.org. Local review runs over plain HTTP (including
 * on a LAN address), where browsers refuse Secure-prefixed cookies. The proxy
 * exposes them unprefixed locally and this restores the upstream names for
 * server-side fetches.
 */
export function upstreamCookie(cookie: string): string {
  if (process.env.NODE_ENV === "production") return cookie;
  return cookie.replace(
    /(^|;\s*)((?:__Secure-|__Host-)?better-auth\.)/g,
    "$1__Secure-$2",
  );
}
