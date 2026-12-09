import { env } from '$env/dynamic/private';
import type { ApiFailure, ApiResult } from '$lib/features/miner/types';
import { apiOrigin } from '$lib/server/api-proxy';
import {
  asRecord,
  parseAccountingMode,
  parseAccountingModeMutation,
  parseAllocations,
  parseAuditEvents,
  parseBalance,
  parseCreditsPage,
  parseDestinationResponse,
  parseDistributionResult,
  parseEpochDetail,
  parseIntegrity,
  parsePayoutList,
  parsePayoutResponse,
  parseSettlementResponse,
} from './parsers.js';
import type {
  AccountingMode,
  AuditEvent,
  Balance,
  CreditsPage,
  DistributionResult,
  EpochDetail,
  IntegrityReport,
  Payout,
  PayoutDestination,
  Settlement,
  UserAllocation,
} from './types.js';

const REQUEST_TIMEOUT_MS = 8_000;

function retryAfterSeconds(headers: Headers): number | null {
  const raw = headers.get('retry-after');
  if (!raw) return null;
  const numeric = Number(raw);
  if (Number.isFinite(numeric) && numeric >= 0) return Math.ceil(numeric);
  const date = Date.parse(raw);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1_000));
}

const AUTH_REQUIRED_MESSAGE = 'Your pool session is no longer valid. Sign in again.';
const FORBIDDEN_MESSAGE = 'This action requires an admin role for this account.';
const NOT_FOUND_MESSAGE = 'The requested ledger record does not exist.';
const VALIDATION_FAILED_MESSAGE =
  'The pool rejected one or more fields. Check the values and try again.';
const RATE_LIMITED_MESSAGE = 'The pool rate limit rejected this request. Wait, then try again.';
const POOL_UNREACHABLE_MESSAGE = 'The pool API could not be reached. Try again shortly.';
const WEB_CONFIG_MESSAGE = 'The web server is missing its pool API origin.';
const INVALID_RESPONSE_MESSAGE = 'The pool API returned a response this page could not read.';

const KNOWN_FAILURES: Record<string, string> = {
  auth_required: AUTH_REQUIRED_MESSAGE,
  forbidden: FORBIDDEN_MESSAGE,
  not_found: NOT_FOUND_MESSAGE,
  validation_failed: VALIDATION_FAILED_MESSAGE,
  invalid_address: 'The pool rejected that payout address as an invalid Qubic identity.',
  insufficient_funds: 'The requested amount exceeds the available payable balance.',
  destination_unverified: 'A verified payout destination is required before requesting a payout.',
  destination_missing: 'No payout destination is registered for this account.',
  destination_invalid: 'The registered payout destination is not a valid Qubic identity.',
  idempotency_key_required: 'The payout form key is missing. Reload the page and try again.',
  idempotency_conflict:
    'This payout form was already used for a different amount. Reload the page and try again.',
  payout_not_approved: 'A payout must be approved before it can be marked paid.',
  payout_paid: 'That payout is already paid. Paid records are immutable.',
  payout_cancelled: 'That payout was cancelled and cannot change state.',
  payout_not_found: 'That payout request does not exist.',
  settlement_conflict:
    'A settlement for this epoch and identity already exists with a different amount or reference.',
  scope_mixed: 'An epoch cannot mix identity-scope and epoch-scope settlements.',
  no_settlement: 'No settlement has been imported for that revenue epoch.',
  epoch_not_found: 'That revenue epoch has no accounting window yet.',
  epoch_settled: 'That epoch is already settled and cannot be distributed again.',
  weights_changed:
    'The confirmed credit set changed after the weights were frozen. Distribution aborted.',
  rate_limited: RATE_LIMITED_MESSAGE,
  pool_unreachable: POOL_UNREACHABLE_MESSAGE,
  web_config: WEB_CONFIG_MESSAGE,
  invalid_response: INVALID_RESPONSE_MESSAGE,
};

function failureMessage(status: number, code: string, retryAfter: number | null): string {
  if (code === 'rate_limited' || status === 429) {
    return retryAfter === null
      ? RATE_LIMITED_MESSAGE
      : `The pool rate limit rejected this request. Try again in ${retryAfter} seconds.`;
  }
  const known = KNOWN_FAILURES[code];
  if (known) return known;
  if (status === 401) return AUTH_REQUIRED_MESSAGE;
  if (status === 403) return FORBIDDEN_MESSAGE;
  if (status === 404) return NOT_FOUND_MESSAGE;
  if (status === 422) return VALIDATION_FAILED_MESSAGE;
  if (status === 409) return 'The ledger state changed while this request was in flight. Reload.';
  if (status >= 500) return 'The pool ledger is temporarily unavailable. Try again shortly.';
  return `The pool rejected the request (HTTP ${status}).`;
}

async function readFailure(response: Response): Promise<ApiFailure> {
  const retryAfter = retryAfterSeconds(response.headers);
  const body = asRecord(await response.json().catch(() => null));
  const code = typeof body?.code === 'string' ? body.code : '';
  const requestId = typeof body?.requestId === 'string' ? body.requestId : null;
  return {
    status: response.status,
    code: code || `http_${response.status}`,
    message: failureMessage(response.status, code, retryAfter),
    requestId,
    retryAfterSeconds: retryAfter,
  };
}

function failure(
  status: number,
  code: string,
  message: string,
  retryAfter: number | null = null,
): ApiResult<never> {
  return {
    ok: false,
    failure: { status, code, message, requestId: null, retryAfterSeconds: retryAfter },
  };
}

interface RequestOptions {
  method?: 'GET' | 'PUT' | 'POST';
  body?: unknown;
  idempotencyKey?: string;
  /** Statuses whose body is still a valid response, such as 409 integrity. */
  acceptStatus?: number[];
}

async function poolRequest<T>(
  fetchImpl: typeof fetch,
  request: Request,
  path: string,
  parse: (value: unknown) => T | null,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  let origin: string;
  try {
    origin = apiOrigin(env.API_ORIGIN);
  } catch {
    return failure(500, 'web_config', WEB_CONFIG_MESSAGE);
  }

  const method = options.method ?? 'GET';
  const headers = new Headers({ accept: 'application/json' });
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  if (options.idempotencyKey) headers.set('idempotency-key', options.idempotencyKey);

  // Ledger mutations enforce trusted-origin and Sec-Fetch-Site checks. The
  // SvelteKit action already validated the browser form; forward the browser
  // origin metadata so the pool applies the same boundary.
  if (method !== 'GET') {
    for (const name of ['origin', 'referer', 'sec-fetch-site']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
  }

  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('content-type', 'application/json');
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetchImpl(`${origin}${path}`, {
      method,
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return failure(503, 'pool_unreachable', POOL_UNREACHABLE_MESSAGE);
  }

  if (!response.ok && !options.acceptStatus?.includes(response.status)) {
    return { ok: false, failure: await readFailure(response) };
  }

  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  let data: T | null;
  try {
    data = parse(payload);
  } catch {
    data = null;
  }
  if (data === null) {
    return failure(502, 'invalid_response', INVALID_RESPONSE_MESSAGE);
  }
  return { ok: true, data };
}

function pathWithQuery(path: string, query: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const encoded = search.toString();
  return encoded ? `${path}?${encoded}` : path;
}

export function fetchAccountingMode(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<AccountingMode>> {
  return poolRequest(fetchImpl, request, '/v1/me/accounting-mode', parseAccountingMode);
}

export function setAccountingMode(
  fetchImpl: typeof fetch,
  request: Request,
  input: { mode: AccountingMode; rigId?: string },
): Promise<ApiResult<AccountingMode>> {
  return poolRequest(fetchImpl, request, '/v1/me/accounting-mode', parseAccountingModeMutation, {
    method: 'PUT',
    body: input,
  });
}

export function fetchBalance(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<Balance>> {
  return poolRequest(fetchImpl, request, '/v1/me/ledger/balance', parseBalance);
}

export function fetchCredits(
  fetchImpl: typeof fetch,
  request: Request,
  options: { epoch?: number; limit?: number } = {},
): Promise<ApiResult<CreditsPage>> {
  return poolRequest(
    fetchImpl,
    request,
    pathWithQuery('/v1/me/ledger/credits', { epoch: options.epoch, limit: options.limit }),
    parseCreditsPage,
  );
}

export function fetchAllocations(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<UserAllocation[]>> {
  return poolRequest(fetchImpl, request, '/v1/me/ledger/allocations', parseAllocations);
}

export function fetchPayoutDestination(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<{ destination: PayoutDestination | null }>> {
  return poolRequest(fetchImpl, request, '/v1/me/payout-destination', parseDestinationResponse);
}

export function setPayoutDestination(
  fetchImpl: typeof fetch,
  request: Request,
  address: string,
): Promise<ApiResult<{ destination: PayoutDestination | null }>> {
  return poolRequest(fetchImpl, request, '/v1/me/payout-destination', parseDestinationResponse, {
    method: 'PUT',
    body: { address },
  });
}

export function fetchPayouts(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<Payout[]>> {
  return poolRequest(fetchImpl, request, '/v1/me/payouts', parsePayoutList);
}

export function createPayout(
  fetchImpl: typeof fetch,
  request: Request,
  amount: string,
  idempotencyKey: string,
): Promise<ApiResult<Payout>> {
  return poolRequest(fetchImpl, request, '/v1/me/payouts', parsePayoutResponse, {
    method: 'POST',
    body: { amount },
    idempotencyKey,
  });
}

export function cancelPayout(
  fetchImpl: typeof fetch,
  request: Request,
  payoutId: string,
): Promise<ApiResult<Payout>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/me/payouts/${encodeURIComponent(payoutId)}/cancel`,
    parsePayoutResponse,
    { method: 'POST' },
  );
}

export function verifyPayoutDestination(
  fetchImpl: typeof fetch,
  request: Request,
  userId: string,
): Promise<ApiResult<{ destination: PayoutDestination | null }>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/admin/payout-destinations/${encodeURIComponent(userId)}/verify`,
    parseDestinationResponse,
    { method: 'POST' },
  );
}

export function fetchAdminPayouts(
  fetchImpl: typeof fetch,
  request: Request,
  query: { status?: string; limit?: number } = {},
): Promise<ApiResult<Payout[]>> {
  return poolRequest(
    fetchImpl,
    request,
    pathWithQuery('/v1/admin/payouts', { status: query.status, limit: query.limit }),
    parsePayoutList,
  );
}

export function approvePayout(
  fetchImpl: typeof fetch,
  request: Request,
  payoutId: string,
): Promise<ApiResult<Payout>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/admin/payouts/${encodeURIComponent(payoutId)}/approve`,
    parsePayoutResponse,
    { method: 'POST' },
  );
}

export function markPayoutPaid(
  fetchImpl: typeof fetch,
  request: Request,
  payoutId: string,
  txReference: string,
): Promise<ApiResult<Payout>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/admin/payouts/${encodeURIComponent(payoutId)}/paid`,
    parsePayoutResponse,
    { method: 'POST', body: { txReference } },
  );
}

export function cancelAdminPayout(
  fetchImpl: typeof fetch,
  request: Request,
  payoutId: string,
): Promise<ApiResult<Payout>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/admin/payouts/${encodeURIComponent(payoutId)}/cancel`,
    parsePayoutResponse,
    { method: 'POST' },
  );
}

export function importSettlement(
  fetchImpl: typeof fetch,
  request: Request,
  input: {
    revenueEpoch: number;
    workEpoch: number;
    scope: 'identity' | 'epoch';
    identity?: string;
    amount: string;
    source: string;
    reference: string;
    feeBps?: number;
    windowEpochs?: number;
  },
): Promise<ApiResult<Settlement>> {
  return poolRequest(
    fetchImpl,
    request,
    '/v1/admin/accounting/settlements',
    parseSettlementResponse,
    { method: 'POST', body: input },
  );
}

export function distributeEpoch(
  fetchImpl: typeof fetch,
  request: Request,
  epoch: number,
): Promise<ApiResult<DistributionResult>> {
  return poolRequest(
    fetchImpl,
    request,
    `/v1/admin/accounting/epochs/${epoch}/distribute`,
    parseDistributionResult,
    { method: 'POST' },
  );
}

export function fetchEpochDetail(
  fetchImpl: typeof fetch,
  request: Request,
  epoch: number,
): Promise<ApiResult<EpochDetail>> {
  return poolRequest(fetchImpl, request, `/v1/admin/accounting/epochs/${epoch}`, parseEpochDetail);
}

export function fetchIntegrity(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<ApiResult<IntegrityReport>> {
  return poolRequest(fetchImpl, request, '/v1/admin/accounting/integrity', parseIntegrity, {
    // 409 is a successful integrity report describing an imbalance.
    acceptStatus: [409],
  });
}

export function fetchAudit(
  fetchImpl: typeof fetch,
  request: Request,
  options: { limit?: number; action?: string } = {},
): Promise<ApiResult<AuditEvent[]>> {
  return poolRequest(
    fetchImpl,
    request,
    pathWithQuery('/v1/admin/accounting/audit', {
      limit: options.limit,
      action: options.action,
    }),
    parseAuditEvents,
  );
}
