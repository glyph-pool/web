import { env } from '$env/dynamic/private';
import { apiOrigin } from '$lib/server/api-proxy';
import type {
  ApiFailure,
  ApiResult,
  IssuedRig,
  Overview,
  OverviewMiner,
  OverviewPool,
  Rig,
} from './types';

const REQUEST_TIMEOUT_MS = 5_000;
const RIG_TOKEN_PATTERN = /^gpr_[A-Za-z0-9_-]{43}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function optionalTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function parseRig(value: unknown): Rig | null {
  if (!isRecord(value)) return null;
  const id = requiredString(value.id);
  const name = requiredString(value.name);
  const tokenPrefix = requiredString(value.tokenPrefix);
  if (!id || !name || !tokenPrefix) return null;

  return {
    id,
    name,
    tokenPrefix,
    createdAt: optionalTimestamp(value.createdAt),
    lastSeenAt: optionalTimestamp(value.lastSeenAt),
    revokedAt: optionalTimestamp(value.revokedAt),
    rotatedAt: optionalTimestamp(value.rotatedAt),
    // Live status and miner version are not part of the rig listing.
  };
}

export function parseOverview(value: unknown): Overview | null {
  if (!isRecord(value)) return null;

  const user = value.user;
  if (!isRecord(user)) return null;
  const username = requiredString(user.username);
  if (!username) return null;

  const session = isRecord(value.session) ? value.session : null;
  const poolRecord = isRecord(value.pool) ? value.pool : null;
  const minerRecord = isRecord(value.miner) ? value.miner : null;

  const miner: OverviewMiner | null =
    minerRecord && typeof minerRecord.displayName === 'string'
      ? {
          displayName: minerRecord.displayName,
          createdAt: optionalTimestamp(minerRecord.createdAt),
        }
      : null;

  const pool: OverviewPool = {
    status: optionalString(poolRecord?.status),
    version: optionalString(poolRecord?.version),
    environment: optionalString(poolRecord?.environment),
  };

  return {
    user: {
      id: optionalString(user.id),
      username,
      displayUsername: optionalString(user.displayUsername),
      role: optionalString(user.role),
      createdAt: optionalTimestamp(user.createdAt),
    },
    miner,
    miners:
      typeof value.miners === 'number' && Number.isInteger(value.miners) && value.miners >= 0
        ? value.miners
        : null,
    session: { expiresAt: optionalTimestamp(session?.expiresAt) },
    pool,
  };
}

export function parseRigList(value: unknown): Rig[] | null {
  if (!isRecord(value) || !Array.isArray(value.rigs)) return null;
  const rigs: Rig[] = [];
  for (const item of value.rigs) {
    const rig = parseRig(item);
    if (!rig) return null;
    rigs.push(rig);
  }
  return rigs;
}

export function parseIssuedRig(value: unknown): IssuedRig | null {
  if (!isRecord(value)) return null;
  const rig = parseRig(value.rig);
  const token = typeof value.token === 'string' ? value.token : '';
  if (!rig || !RIG_TOKEN_PATTERN.test(token)) return null;
  return { rig, token };
}

export function parseSingleRig(value: unknown): Rig | null {
  if (!isRecord(value)) return null;
  return parseRig(value.rig);
}

export function parseEmpty(value: unknown): true | null {
  return value === null ? true : null;
}

function retryAfterSeconds(headers: Headers): number | null {
  const raw = headers.get('retry-after');
  if (!raw) return null;
  const numeric = Number(raw);
  if (Number.isFinite(numeric) && numeric >= 0) return Math.ceil(numeric);
  const date = Date.parse(raw);
  if (Number.isNaN(date)) return null;
  return Math.max(0, Math.ceil((date - Date.now()) / 1_000));
}

function failureMessage(status: number, code: string, retryAfter: number | null): string {
  if (status === 401 || code === 'auth_required') {
    return 'Your pool session is no longer valid. Sign in again.';
  }
  if (status === 403 || code === 'forbidden') {
    return 'The pool rejected this request for this account.';
  }
  if (status === 404 || code === 'not_found') {
    return 'The rig was not found for this account.';
  }
  if (code === 'rig_revoked') {
    return 'That rig is revoked. Its credential cannot be changed; create a new rig instead.';
  }
  if (code === 'validation_failed' || status === 422) {
    return 'The rig name was rejected. Use 1 to 64 characters without control characters.';
  }
  if (status === 409) {
    return 'The rig changed while this request was in flight. Reload and try again.';
  }
  if (status === 429 || code === 'rate_limited') {
    return retryAfter === null
      ? 'Too many rig changes. Wait for the rate limit to reset, then try again.'
      : `Too many rig changes. Try again in ${retryAfter} seconds.`;
  }
  if (status === 503) {
    return 'The pool is temporarily unavailable. Try again shortly.';
  }
  if (status >= 500) {
    return 'The pool could not complete the request. Try again or use the request ID in support.';
  }
  return `The pool rejected the request (HTTP ${status}).`;
}

async function readFailure(response: Response): Promise<ApiFailure> {
  const retryAfter = retryAfterSeconds(response.headers);
  const body: unknown = await response.json().catch(() => null);
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : '';
  const requestId = isRecord(body) && typeof body.requestId === 'string' ? body.requestId : null;

  return {
    status: response.status,
    code: code || `http_${response.status}`,
    // The problem `detail` is diagnostic and is never rendered verbatim.
    message: failureMessage(response.status, code, retryAfter),
    requestId,
    retryAfterSeconds: retryAfter,
  };
}

function failure(
  status: number,
  code: string,
  message: string,
  requestId: string | null = null,
  retryAfter: number | null = null,
): ApiResult<never> {
  return {
    ok: false,
    failure: { status, code, message, requestId, retryAfterSeconds: retryAfter },
  };
}

async function requestPool<T>(
  fetchImpl: typeof fetch,
  request: Request,
  path: string,
  parse: (value: unknown) => T | null,
  init: { method?: string; body?: unknown } = {},
): Promise<ApiResult<T>> {
  let origin: string;
  try {
    origin = apiOrigin(env.API_ORIGIN);
  } catch {
    return failure(500, 'web_config', 'The web server is missing its pool API origin.');
  }

  const headers = new Headers({ accept: 'application/json' });
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);

  let body: string | undefined;
  if (init.body !== undefined) {
    headers.set('content-type', 'application/json');
    body = JSON.stringify(init.body);
  }

  let response: Response;
  try {
    // The SvelteKit action is the CSRF boundary; this server-to-pool call is a
    // trusted client and deliberately sends no browser Origin metadata.
    response = await fetchImpl(`${origin}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return failure(
      503,
      'pool_unreachable',
      'The pool API could not be reached. Try again shortly.',
    );
  }

  if (!response.ok) {
    return { ok: false, failure: await readFailure(response) };
  }

  let payload: unknown = null;
  if (response.status !== 204) {
    payload = await response.json().catch(() => null);
  }

  let data: T | null;
  try {
    data = parse(payload);
  } catch {
    data = null;
  }
  if (data === null) {
    return failure(502, 'invalid_response', 'The pool API returned an unexpected response.');
  }

  return { ok: true, data };
}

export function fetchOverview(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<Overview>> {
  return requestPool(fetchImpl, request, '/v1/me/overview', parseOverview);
}

export function fetchRigs(fetchImpl: typeof fetch, request: Request): Promise<ApiResult<Rig[]>> {
  return requestPool(fetchImpl, request, '/v1/rigs', parseRigList);
}

export function createRig(
  fetchImpl: typeof fetch,
  request: Request,
  name: string,
): Promise<ApiResult<IssuedRig>> {
  return requestPool(fetchImpl, request, '/v1/rigs', parseIssuedRig, {
    method: 'POST',
    body: { name },
  });
}

export function renameRig(
  fetchImpl: typeof fetch,
  request: Request,
  rigId: string,
  name: string,
): Promise<ApiResult<Rig>> {
  return requestPool(fetchImpl, request, `/v1/rigs/${encodeURIComponent(rigId)}`, parseSingleRig, {
    method: 'PATCH',
    body: { name },
  });
}

export function rotateRig(
  fetchImpl: typeof fetch,
  request: Request,
  rigId: string,
): Promise<ApiResult<IssuedRig>> {
  return requestPool(
    fetchImpl,
    request,
    `/v1/rigs/${encodeURIComponent(rigId)}/rotate`,
    parseIssuedRig,
    { method: 'POST' },
  );
}

export function revokeRig(
  fetchImpl: typeof fetch,
  request: Request,
  rigId: string,
): Promise<ApiResult<true>> {
  return requestPool(fetchImpl, request, `/v1/rigs/${encodeURIComponent(rigId)}`, parseEmpty, {
    method: 'DELETE',
  });
}
