import { type ActionFailure, error, fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import {
  approvePayout,
  cancelAdminPayout,
  distributeEpoch,
  fetchAdminPayouts,
  fetchAudit,
  fetchEpochDetail,
  fetchIntegrity,
  importSettlement,
  markPayoutPaid,
  verifyPayoutDestination,
} from '$lib/features/ledger/api.server';
import type { FormFailure, OpsActionIntent, OpsActionResult } from '$lib/features/ledger/types';
import {
  validateEpoch,
  validatePayoutId,
  validateSettlementForm,
  validateTxReference,
} from '$lib/features/ledger/validation';
import type { ApiFailure } from '$lib/features/miner/types';
import { type OpsOverview, parseAdminOverview } from '$lib/features/ops/overview.js';
import { apiOrigin } from '$lib/server/api-proxy';
import type { Actions, PageServerLoad } from './$types';

const RETURN_PATH = '/ops';
const PAYOUT_STATUSES = ['requested', 'approved', 'paid', 'cancelled'];

function loginRedirect(): never {
  redirect(303, `/login?redirectTo=${encodeURIComponent(RETURN_PATH)}`);
}

function formString(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === 'string' ? value : null;
}

function validationFailure(intent: OpsActionIntent, message: string): ActionFailure<FormFailure> {
  return fail(422, {
    ok: false,
    intent,
    error: message,
    code: 'validation_failed',
    status: 422,
    requestId: null,
    retryAfterSeconds: null,
  } satisfies FormFailure);
}

function actionFailure(intent: OpsActionIntent, failure: ApiFailure): ActionFailure<FormFailure> {
  if (failure.status === 401) loginRedirect();
  return fail(failure.status, {
    ok: false,
    intent,
    error: failure.message,
    code: failure.code,
    status: failure.status,
    requestId: failure.requestId,
    retryAfterSeconds: failure.retryAfterSeconds,
  } satisfies FormFailure);
}

async function loadOverview(
  fetchImpl: typeof fetch,
  request: Request,
): Promise<{ overview: OpsOverview; fetchedAt: string }> {
  const cookie = request.headers.get('cookie') ?? '';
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
    response = await fetchImpl(`${origin}/v1/admin/overview`, {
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

  if (response.status === 401) loginRedirect();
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
}

export const load: PageServerLoad = async ({ fetch, request, url }) => {
  const overviewPromise = loadOverview(fetch, request);

  const rawStatus = url.searchParams.get('status');
  const payoutStatus = rawStatus && PAYOUT_STATUSES.includes(rawStatus) ? rawStatus : null;
  const rawEpoch = url.searchParams.get('epoch');
  const epochQuery = rawEpoch === null ? null : validateEpoch(rawEpoch);
  const rawAction = url.searchParams.get('action');
  const auditAction =
    rawAction !== null && /^[A-Za-z0-9._-]{1,100}$/.test(rawAction) ? rawAction : null;

  const [overviewResult, integrity, audit, payouts, epoch] = await Promise.all([
    overviewPromise,
    fetchIntegrity(fetch, request),
    fetchAudit(fetch, request, { limit: 100, ...(auditAction ? { action: auditAction } : {}) }),
    fetchAdminPayouts(fetch, request, {
      limit: 100,
      ...(payoutStatus ? { status: payoutStatus } : {}),
    }),
    epochQuery?.ok ? fetchEpochDetail(fetch, request, epochQuery.value) : Promise.resolve(null),
  ]);

  for (const result of [integrity, audit, payouts, epoch]) {
    if (result && !result.ok && result.failure.status === 401) loginRedirect();
  }

  return {
    overview: overviewResult.overview,
    fetchedAt: overviewResult.fetchedAt,
    integrity: integrity.ok ? integrity.data : null,
    integrityError: integrity.ok ? null : integrity.failure,
    audit: audit.ok ? audit.data : [],
    auditError: audit.ok ? null : audit.failure,
    adminPayouts: payouts.ok ? payouts.data : [],
    adminPayoutsError: payouts.ok ? null : payouts.failure,
    payoutStatus,
    auditAction,
    epochQueryRaw: rawEpoch,
    epochInputError: epochQuery !== null && !epochQuery.ok ? epochQuery.error : null,
    epochDetail: epoch?.ok ? epoch.data : null,
    epochError: epoch && !epoch.ok && epoch.failure.code !== 'not_found' ? epoch.failure : null,
    epochMissing: epoch !== null && !epoch.ok && epoch.failure.code === 'not_found',
  };
};

export const actions: Actions = {
  'import-settlement': async ({ fetch, request }) => {
    const form = await request.formData();
    const input = validateSettlementForm(form);
    if (!input.ok) return validationFailure('import-settlement', input.error);

    const result = await importSettlement(fetch, request, input.value);
    if (!result.ok) return actionFailure('import-settlement', result.failure);

    return {
      ok: true,
      intent: 'import-settlement',
      message: `Settlement recorded for revenue epoch ${result.data.revenueEpoch} (${result.data.amount} QU). Load that epoch to inspect distribution.`,
    } satisfies OpsActionResult;
  },

  distribute: async ({ fetch, request }) => {
    const form = await request.formData();
    const epoch = validateEpoch(formString(form, 'epoch'));
    if (!epoch.ok) return validationFailure('distribute', epoch.error);

    const result = await distributeEpoch(fetch, request, epoch.value);
    if (!result.ok) return actionFailure('distribute', result.failure);

    return {
      ok: true,
      intent: 'distribute',
      message: `Epoch ${result.data.revenueEpoch} distributed: gross ${result.data.gross} QU, fee ${result.data.fee} QU, net ${result.data.net} QU, unallocated ${result.data.unallocated} QU.`,
    } satisfies OpsActionResult;
  },

  approve: async ({ fetch, request }) => {
    const form = await request.formData();
    const payoutId = validatePayoutId(formString(form, 'payoutId'));
    if (!payoutId.ok) return validationFailure('approve', payoutId.error);

    const result = await approvePayout(fetch, request, payoutId.value);
    if (!result.ok) return actionFailure('approve', result.failure);

    return {
      ok: true,
      intent: 'approve',
      message: `Payout ${result.data.id} approved for ${result.data.amount} QU.`,
    } satisfies OpsActionResult;
  },

  paid: async ({ fetch, request }) => {
    const form = await request.formData();
    const payoutId = validatePayoutId(formString(form, 'payoutId'));
    if (!payoutId.ok) return validationFailure('paid', payoutId.error);
    const txReference = validateTxReference(formString(form, 'txReference'));
    if (!txReference.ok) return validationFailure('paid', txReference.error);

    const result = await markPayoutPaid(fetch, request, payoutId.value, txReference.value);
    if (!result.ok) return actionFailure('paid', result.failure);

    return {
      ok: true,
      intent: 'paid',
      message: `Payout ${result.data.id} marked paid with external reference ${result.data.txReference}.`,
    } satisfies OpsActionResult;
  },

  cancel: async ({ fetch, request }) => {
    const form = await request.formData();
    const payoutId = validatePayoutId(formString(form, 'payoutId'));
    if (!payoutId.ok) return validationFailure('cancel', payoutId.error);

    const result = await cancelAdminPayout(fetch, request, payoutId.value);
    if (!result.ok) return actionFailure('cancel', result.failure);

    return {
      ok: true,
      intent: 'cancel',
      message: `Payout ${result.data.id} cancelled and its reserve released.`,
    } satisfies OpsActionResult;
  },

  'verify-destination': async ({ fetch, request }) => {
    const form = await request.formData();
    const userId = formString(form, 'userId')?.trim() ?? '';
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(userId)) {
      return validationFailure('verify-destination', 'Enter the account user ID to verify.');
    }

    const result = await verifyPayoutDestination(fetch, request, userId);
    if (!result.ok) return actionFailure('verify-destination', result.failure);

    return {
      ok: true,
      intent: 'verify-destination',
      message: `Destination ${result.data.destination?.address ?? userId} verified for user ${userId}.`,
    } satisfies OpsActionResult;
  },
};
