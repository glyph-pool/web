import { type ActionFailure, fail, redirect } from '@sveltejs/kit';
import {
  createRig,
  fetchRigs,
  renameRig,
  revokeRig,
  rotateRig,
} from '$lib/features/miner/api.server';
import type {
  ApiFailure,
  RigActionFailure,
  RigActionIntent,
  RigActionSuccess,
} from '$lib/features/miner/types';
import { isValidRigId, validateRigName } from '$lib/features/miner/validation';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const result = await fetchRigs(fetch, request);

  if (!result.ok && result.failure.status === 401) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
  }

  return {
    rigs: result.ok ? result.data : [],
    rigsError: result.ok ? null : result.failure,
  };
};

function loginRedirect(): never {
  redirect(303, `/login?redirectTo=${encodeURIComponent('/rigs')}`);
}

function validationFailure(
  intent: RigActionIntent,
  rigId: string | null,
  error: string,
): RigActionFailure {
  return {
    ok: false,
    intent,
    rigId,
    error,
    code: 'validation_failed',
    status: 422,
    requestId: null,
    retryAfterSeconds: null,
  };
}

function actionFailure(
  failure: ApiFailure,
  intent: RigActionIntent,
  rigId: string | null,
): ActionFailure<RigActionFailure> {
  if (failure.status === 401) loginRedirect();
  return fail(failure.status, {
    ok: false,
    intent,
    rigId,
    error: failure.message,
    code: failure.code,
    status: failure.status,
    requestId: failure.requestId,
    retryAfterSeconds: failure.retryAfterSeconds,
  } satisfies RigActionFailure);
}

function formString(form: FormData, name: string): string | null {
  const value = form.get(name);
  return typeof value === 'string' ? value : null;
}

function readRigId(form: FormData): string | null {
  const value = formString(form, 'rigId');
  return isValidRigId(value) ? value : null;
}

export const actions: Actions = {
  create: async ({ fetch, request }) => {
    const form = await request.formData();
    const name = validateRigName(formString(form, 'name'));
    if (!name.ok) {
      return fail(422, validationFailure('create', null, name.error));
    }

    const result = await createRig(fetch, request, name.name);
    if (!result.ok) return actionFailure(result.failure, 'create', null);

    return {
      ok: true,
      intent: 'create',
      rig: result.data.rig,
      token: result.data.token,
      message: `Rig “${result.data.rig.name}” created. Copy its Rig ID now; it will not be shown again.`,
    } satisfies RigActionSuccess;
  },

  rename: async ({ fetch, request }) => {
    const form = await request.formData();
    const rigId = readRigId(form);
    if (!rigId) {
      return fail(422, validationFailure('rename', null, 'Choose a valid rig.'));
    }

    const name = validateRigName(formString(form, 'name'));
    if (!name.ok) {
      return fail(422, validationFailure('rename', rigId, name.error));
    }

    const result = await renameRig(fetch, request, rigId, name.name);
    if (!result.ok) return actionFailure(result.failure, 'rename', rigId);

    return {
      ok: true,
      intent: 'rename',
      rig: result.data,
      token: null,
      message: `Rig renamed to “${result.data.name}”.`,
    } satisfies RigActionSuccess;
  },

  rotate: async ({ fetch, request }) => {
    const form = await request.formData();
    const rigId = readRigId(form);
    if (!rigId) {
      return fail(422, validationFailure('rotate', null, 'Choose a valid rig.'));
    }

    const result = await rotateRig(fetch, request, rigId);
    if (!result.ok) return actionFailure(result.failure, 'rotate', rigId);

    return {
      ok: true,
      intent: 'rotate',
      rig: result.data.rig,
      token: result.data.token,
      message: `New Rig ID issued for “${result.data.rig.name}”. The previous ID no longer works.`,
    } satisfies RigActionSuccess;
  },

  revoke: async ({ fetch, request }) => {
    const form = await request.formData();
    const rigId = readRigId(form);
    if (!rigId) {
      return fail(422, validationFailure('revoke', null, 'Choose a valid rig.'));
    }

    const result = await revokeRig(fetch, request, rigId);
    if (!result.ok) return actionFailure(result.failure, 'revoke', rigId);

    return {
      ok: true,
      intent: 'revoke',
      rig: null,
      rigId,
      token: null,
      message: 'Rig revoked. Its credential no longer authenticates.',
    } satisfies RigActionSuccess;
  },
};
