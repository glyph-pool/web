import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';

const HOP_BY_HOP: Record<string, true> = {
  connection: true,
  'keep-alive': true,
  'proxy-authenticate': true,
  'proxy-authorization': true,
  te: true,
  trailer: true,
  'transfer-encoding': true,
  upgrade: true,
  host: true,
};

function apiOrigin(): string {
  const origin = env.API_ORIGIN?.trim();
  if (!origin) {
    throw new Error('API_ORIGIN is not configured');
  }
  return origin.replace(/\/+$/, '');
}

function problem(status: number, detail: string): Response {
  return new Response(
    JSON.stringify({
      type: 'https://pool.glyphq.org/problems/web_proxy',
      title: 'Pool API unavailable',
      status,
      detail,
    }),
    {
      status,
      headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' },
    },
  );
}

/**
 * Same-origin proxy for the browser. The web Worker and the API share the
 * `.pool.glyphq.org` cookie, so the browser never needs to resolve the API
 * hostname and no CORS preflight is required. TUI clients still call the API
 * origin directly.
 */
const handler: RequestHandler = async ({ request, url }) => {
  let origin: string;
  try {
    origin = apiOrigin();
  } catch {
    return problem(500, 'The web proxy is not configured.');
  }

  const target = new URL(`${origin}${url.pathname}${url.search}`);
  const headers = new Headers(request.headers);
  for (const name of Object.keys(HOP_BY_HOP)) headers.delete(name);
  headers.delete('content-length');
  headers.delete('accept-encoding');

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer();
  }

  let response: Response;
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return problem(502, 'The pool API could not be reached.');
  }

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');
  responseHeaders.set('cache-control', 'no-store');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
