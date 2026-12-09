import { env } from '$env/dynamic/private';
import { apiOrigin, proxyRequest, proxyTargetUrl } from '$lib/server/api-proxy';
import type { RequestHandler } from './$types';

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
 * Same-origin browser surface. `/api/auth/*` remains better-auth and
 * `/api/v1/*` maps to the pool's `/v1/*`. Server functions call `API_ORIGIN`
 * directly; only the browser needs this proxy.
 */
const handler: RequestHandler = async ({ request, url }) => {
  let origin: string;
  try {
    origin = apiOrigin(env.API_ORIGIN);
  } catch {
    return problem(500, 'The web proxy is not configured.');
  }

  let response: Response;
  try {
    response = await proxyRequest(request, proxyTargetUrl(origin, url));
  } catch {
    return problem(502, 'The pool API could not be reached.');
  }

  return response;
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
