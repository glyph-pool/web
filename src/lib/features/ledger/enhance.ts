import type { SubmitFunction } from '@sveltejs/kit';
import { applyAction } from '$app/forms';
import { goto } from '$app/navigation';

/**
 * Keep forms on the page, apply the action result, and re-run the load only
 * after a successful mutation so ledger values reflect the new server state.
 * Failures stay visible without discarding the user's input.
 */
export const enhanceLedgerForm: SubmitFunction = () => {
  return async ({ result, update }) => {
    if (result.type === 'redirect') {
      await goto(result.location);
      return;
    }
    const wasSuccess = result.type === 'success';
    await applyAction(result);
    if (wasSuccess) await update({ reset: false });
  };
};
