import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { apiOrigin } from '../server/api-proxy';
import type { authClient } from './client';

type PoolSession = typeof authClient.$Infer.Session;

export type SessionLookup = {
  username: string;
  session: PoolSession;
};

/**
 * Verify the browser session against the pool. The web never decodes the
 * cookie itself; it forwards the incoming header and lets the pool decide.
 *
 * Missing sessions redirect to the login page. A pool outage is an explicit
 * error so it can never be mistaken for a successful logout.
 */
export async function requirePoolSession(
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  request: Request,
  returnPath: string,
): Promise<SessionLookup> {
  const cookie = request.headers.get('cookie') ?? '';

  let api: string;
  try {
    api = apiOrigin(env.API_ORIGIN);
  } catch {
    throw error(500, 'The pool API origin is not configured.');
  }

  let response: Response;
  try {
    response = await fetch(`${api}/api/auth/get-session`, {
      headers: cookie ? { cookie } : {},
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw error(502, 'The pool API is unavailable. Try again shortly.');
  }

  if (response.status === 401 || response.status === 403) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(returnPath)}`);
  }
  if (!response.ok) {
    throw error(502, `The pool API could not verify this session (HTTP ${response.status}).`);
  }

  const session = (await response.json().catch(() => null)) as PoolSession | null;
  if (!session?.user) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(returnPath)}`);
  }

  const username = session.user.username ?? session.user.displayUsername ?? session.user.name;
  if (!username) {
    throw error(502, 'The pool API returned a session without a username.');
  }

  return { username, session };
}
