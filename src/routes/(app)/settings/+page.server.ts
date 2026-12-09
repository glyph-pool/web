import { type ActionFailure, fail, redirect } from '@sveltejs/kit';
import { fetchAccountingMode, setAccountingMode } from '$lib/features/ledger/api.server';
import type { FormFailure, PayoutActionResult } from '$lib/features/ledger/types';
import { validateMode } from '$lib/features/ledger/validation';
import type { ApiFailure } from '$lib/features/miner/types';
import type { Actions, PageServerLoad } from './$types';

const RETURN_PATH = '/settings';

function loginRedirect(): never {
  redirect(303, `/login?redirectTo=${encodeURIComponent(RETURN_PATH)}`);
}

export const load: PageServerLoad = async ({ fetch, request }) => {
  const mode = await fetchAccountingMode(fetch, request);
  if (!mode.ok && mode.failure.status === 401) loginRedirect();
  return {
    accountingMode: mode.ok ? mode.data : null,
    modeError: mode.ok ? null : mode.failure,
  };
};

function actionFailure(failure: ApiFailure): ActionFailure<FormFailure> {
  if (failure.status === 401) loginRedirect();
  return fail(failure.status, {
    ok: false,
    intent: 'mode',
    error: failure.message,
    code: failure.code,
    status: failure.status,
    requestId: failure.requestId,
    retryAfterSeconds: failure.retryAfterSeconds,
  } satisfies FormFailure);
}

export const actions: Actions = {
  mode: async ({ fetch, request }) => {
    const form = await request.formData();
    const raw = form.get('mode');
    const mode = validateMode(typeof raw === 'string' ? raw : null);
    if (!mode.ok) {
      return fail(422, {
        ok: false,
        intent: 'mode',
        error: mode.error,
        code: 'validation_failed',
        status: 422,
        requestId: null,
        retryAfterSeconds: null,
      } satisfies FormFailure);
    }

    const result = await setAccountingMode(fetch, request, { mode: mode.value });
    if (!result.ok) return actionFailure(result.failure);

    return {
      ok: true,
      intent: 'mode',
      message: `Account accounting mode set to ${result.data}.`,
    } satisfies PayoutActionResult;
  },
};
