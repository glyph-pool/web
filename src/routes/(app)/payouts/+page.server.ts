import { type ActionFailure, fail, redirect } from '@sveltejs/kit';
import {
  cancelPayout,
  createPayout,
  fetchAccountingMode,
  fetchAllocations,
  fetchBalance,
  fetchCredits,
  fetchPayoutDestination,
  fetchPayouts,
  setAccountingMode,
  setPayoutDestination,
} from '$lib/features/ledger/api.server';
import type {
  FormFailure,
  PayoutActionIntent,
  PayoutActionResult,
} from '$lib/features/ledger/types';
import {
  validateAmount,
  validateEpoch,
  validateIdempotencyKey,
  validateMode,
  validatePayoutId,
  validateQubicAddress,
} from '$lib/features/ledger/validation';
import { fetchRigs } from '$lib/features/miner/api.server';
import type { ApiFailure } from '$lib/features/miner/types';
import { isValidRigId } from '$lib/features/miner/validation';
import type { Actions, PageServerLoad } from './$types';

const RETURN_PATH = '/payouts';
const CREDIT_LIMIT = 50;

function formString(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === 'string' ? value : null;
}

function loginRedirect(): never {
  redirect(303, `/login?redirectTo=${encodeURIComponent(RETURN_PATH)}`);
}

function actionFailure(
  intent: PayoutActionIntent,
  failure: ApiFailure,
): ActionFailure<FormFailure> {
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

function validationFailure(intent: PayoutActionIntent, error: string): ActionFailure<FormFailure> {
  return fail(422, {
    ok: false,
    intent,
    error,
    code: 'validation_failed',
    status: 422,
    requestId: null,
    retryAfterSeconds: null,
  } satisfies FormFailure);
}

export const load: PageServerLoad = async ({ fetch, request, url }) => {
  const [mode, balance, destination, payouts, allocations, initialCredits, rigs] =
    await Promise.all([
      fetchAccountingMode(fetch, request),
      fetchBalance(fetch, request),
      fetchPayoutDestination(fetch, request),
      fetchPayouts(fetch, request),
      fetchAllocations(fetch, request),
      fetchCredits(fetch, request, { limit: CREDIT_LIMIT }),
      fetchRigs(fetch, request),
    ]);

  const results = [mode, balance, destination, payouts, allocations, initialCredits, rigs];
  if (results.some((result) => !result.ok && result.failure.status === 401)) {
    loginRedirect();
  }

  const requestedEpochRaw = url.searchParams.get('epoch');
  const requestedEpoch = requestedEpochRaw === null ? null : validateEpoch(requestedEpochRaw);
  let creditEpoch: number | null = null;
  let credits = initialCredits.ok ? initialCredits.data.credits : [];
  let creditSummary = initialCredits.ok ? initialCredits.data.summary : null;
  let creditSummaryError: ApiFailure | null = null;
  let epochQueryError: string | null =
    requestedEpoch !== null && !requestedEpoch.ok ? requestedEpoch.error : null;

  if (requestedEpoch?.ok) {
    const selected = await fetchCredits(fetch, request, {
      epoch: requestedEpoch.value,
      limit: CREDIT_LIMIT,
    });
    if (!selected.ok) {
      if (selected.failure.status === 401) loginRedirect();
      creditSummaryError = selected.failure;
      epochQueryError = selected.failure.message;
    } else {
      creditEpoch = requestedEpoch.value;
      credits = selected.data.credits;
      creditSummary = selected.data.summary;
    }
  } else if (initialCredits.ok && initialCredits.data.credits.length > 0) {
    let latest = 0;
    for (const credit of initialCredits.data.credits) {
      if (credit.workEpoch > latest) latest = credit.workEpoch;
    }
    const summary = await fetchCredits(fetch, request, {
      epoch: latest,
      limit: CREDIT_LIMIT,
    });
    if (!summary.ok) {
      if (summary.failure.status === 401) loginRedirect();
      creditSummaryError = summary.failure;
    } else {
      creditEpoch = latest;
      credits = summary.data.credits;
      creditSummary = summary.data.summary;
    }
  }

  return {
    accountingMode: mode.ok ? mode.data : null,
    modeError: mode.ok ? null : mode.failure,
    balance: balance.ok ? balance.data : null,
    balanceError: balance.ok ? null : balance.failure,
    destination: destination.ok ? destination.data.destination : null,
    destinationError: destination.ok ? null : destination.failure,
    payouts: payouts.ok ? payouts.data : [],
    payoutsError: payouts.ok ? null : payouts.failure,
    allocations: allocations.ok ? allocations.data : [],
    allocationsError: allocations.ok ? null : allocations.failure,
    credits,
    creditEpoch,
    creditSummary,
    creditSummaryError,
    creditsError: initialCredits.ok ? null : initialCredits.failure,
    epochQueryError,
    rigs: rigs.ok ? rigs.data : [],
    rigsError: rigs.ok ? null : rigs.failure,
    payoutIdempotencyKey: crypto.randomUUID(),
  };
};

export const actions: Actions = {
  mode: async ({ fetch, request }) => {
    const form = await request.formData();
    const mode = validateMode(formString(form, 'mode'));
    if (!mode.ok) return validationFailure('mode', mode.error);

    const rawRigId = formString(form, 'rigId');
    const rigId = rawRigId && rawRigId.length > 0 ? rawRigId : null;
    if (rigId !== null && !isValidRigId(rigId)) {
      return validationFailure('mode', 'Choose a rig owned by this account.');
    }

    const result = await setAccountingMode(
      fetch,
      request,
      rigId === null ? { mode: mode.value } : { mode: mode.value, rigId },
    );
    if (!result.ok) return actionFailure('mode', result.failure);

    return {
      ok: true,
      intent: 'mode',
      message:
        rigId === null
          ? `Account accounting mode set to ${result.data}.`
          : `Rig accounting mode set to ${result.data}.`,
    } satisfies PayoutActionResult;
  },

  destination: async ({ fetch, request }) => {
    const form = await request.formData();
    const address = validateQubicAddress(formString(form, 'address'));
    if (!address.ok) return validationFailure('destination', address.error);

    const current = await fetchPayoutDestination(fetch, request);
    if (!current.ok) return actionFailure('destination', current.failure);
    if (current.data.destination !== null && formString(form, 'confirm') !== 'yes') {
      return validationFailure(
        'destination',
        'Confirm that saving a new address resets verification before a payout can be requested.',
      );
    }

    const result = await setPayoutDestination(fetch, request, address.value);
    if (!result.ok) return actionFailure('destination', result.failure);

    return {
      ok: true,
      intent: 'destination',
      message:
        'Payout destination saved. It is unverified until an operator verifies the Qubic identity.',
    } satisfies PayoutActionResult;
  },

  request: async ({ fetch, request }) => {
    const form = await request.formData();
    const amount = validateAmount(formString(form, 'amount'));
    if (!amount.ok) return validationFailure('request', amount.error);
    const key = validateIdempotencyKey(formString(form, 'idempotencyKey'));
    if (!key.ok) return validationFailure('request', key.error);

    const result = await createPayout(fetch, request, amount.value, key.value);
    if (!result.ok) return actionFailure('request', result.failure);

    return {
      ok: true,
      intent: 'request',
      message: `Payout request for ${result.data.amount} QU created and reserved.`,
      idempotencyKey: crypto.randomUUID(),
    } satisfies PayoutActionResult;
  },

  cancel: async ({ fetch, request }) => {
    const form = await request.formData();
    const payoutId = validatePayoutId(formString(form, 'payoutId'));
    if (!payoutId.ok) return validationFailure('cancel', payoutId.error);

    const result = await cancelPayout(fetch, request, payoutId.value);
    if (!result.ok) return actionFailure('cancel', result.failure);

    return {
      ok: true,
      intent: 'cancel',
      message: 'Payout request cancelled and its reserve released to the payable balance.',
    } satisfies PayoutActionResult;
  },
};
