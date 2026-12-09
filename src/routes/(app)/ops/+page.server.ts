import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { parseAdminOverview } from '$lib/features/ops/overview.js';
import { apiOrigin } from '$lib/server/api-proxy';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, url, setHeaders }) => {
  const cookie = request.headers.get('cookie') ?? '';
  setHeaders({ 'cache-control': 'private, no-store' });

  let origin: string;
  try {
    origin = apiOrigin(env.API_ORIGIN);
  } catch {
    throw error(503, {
      message: 'The pool API origin is not configured, so the admin overview is unavailable.',
      code: 'api_unconfigured',
    });
  }

  let response: Response;
  try {
    response = await fetch(`${origin}/v1/admin/overview`, {
      headers: {
        accept: 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw error(503, {
      message: 'The pool API could not be reached, so the admin overview is unavailable.',
      code: 'api_unreachable',
    });
  }

  if (response.status === 401) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
  }
  if (response.status === 403) {
    throw error(403, {
      message: 'An admin role is required for the operations overview.',
      code: 'forbidden',
    });
  }
  if (response.status === 404) {
    throw error(404, {
      message: 'The pool API does not expose the admin overview.',
      code: 'overview_not_exposed',
    });
  }
  if (response.status === 429) {
    throw error(429, {
      message: 'The pool API asked this client to retry the admin overview later.',
      code: 'rate_limited',
    });
  }
  if (response.status >= 500) {
    throw error(503, {
      message: 'The pool admin overview is unavailable.',
      code: 'api_unavailable',
    });
  }
  if (!response.ok) {
    throw error(502, {
      message: 'The pool API returned an unexpected status for the admin overview.',
      code: 'upstream_error',
    });
  }

  const body = await response.json().catch(() => null);
  const overview = parseAdminOverview(body);
  if (!overview) {
    throw error(502, {
      message: 'The pool API returned an admin overview this page could not read.',
      code: 'unreadable_overview',
    });
  }

  return { overview, fetchedAt: new Date().toISOString() };
};
