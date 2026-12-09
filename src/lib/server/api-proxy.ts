const HOP_BY_HOP_HEADERS = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
];

/**
 * Response headers that are session-equivalent credentials and must never be
 * readable by browser JavaScript. The pool no longer issues `set-auth-token`,
 * and the proxy strips it anyway so a future upstream regression cannot leak a
 * bearer token through this same-origin surface.
 */
const BROWSER_UNSAFE_RESPONSE_HEADERS = ['set-auth-token'];

/** Resolve and validate the server-only pool API origin. */
export function apiOrigin(value: string | undefined): string {
  const origin = value?.trim();
  if (!origin) {
    throw new Error('API_ORIGIN is not configured');
  }
  return origin.replace(/\/+$/, '');
}

/**
 * Explicit same-origin mapping:
 * - `/api/auth/*` is better-auth and keeps its prefix.
 * - `/api/v1/*` is the pool's `/v1/*` API.
 * - Anything else is forwarded unchanged for the upstream to reject.
 */
export function upstreamPath(pathname: string): string {
  if (pathname === '/api/auth' || pathname.startsWith('/api/auth/')) {
    return pathname;
  }
  if (pathname === '/api/v1') {
    return '/v1';
  }
  if (pathname.startsWith('/api/v1/')) {
    return pathname.slice('/api'.length);
  }
  return pathname;
}

export function proxyTargetUrl(origin: string, url: URL): string {
  return `${origin}${upstreamPath(url.pathname)}${url.search}`;
}

export function proxyResponseHeaders(source: Headers): Headers {
  const headers = new Headers(source);
  for (const name of BROWSER_UNSAFE_RESPONSE_HEADERS) {
    headers.delete(name);
  }
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.delete('transfer-encoding');
  headers.set('cache-control', 'no-store');
  return headers;
}

export async function proxyRequest(
  request: Request,
  target: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const headers = new Headers(request.headers);
  for (const name of HOP_BY_HOP_HEADERS) {
    headers.delete(name);
  }
  headers.delete('content-length');
  headers.delete('accept-encoding');

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer();
  }

  const response = await fetchImpl(target, {
    method: request.method,
    headers,
    body,
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: proxyResponseHeaders(response.headers),
  });
}
