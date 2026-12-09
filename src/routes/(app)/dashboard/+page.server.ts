import { redirect } from '@sveltejs/kit';
import { fetchAccountingMode } from '$lib/features/ledger/api.server';
import { fetchOverview, fetchRigs } from '$lib/features/miner/api.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, url }) => {
  const [overview, rigs, mode] = await Promise.all([
    fetchOverview(fetch, request),
    fetchRigs(fetch, request),
    fetchAccountingMode(fetch, request),
  ]);

  for (const result of [overview, rigs, mode]) {
    if (!result.ok && result.failure.status === 401) {
      redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
    }
  }

  return {
    overview: overview.ok ? overview.data : null,
    overviewError: overview.ok ? null : overview.failure,
    rigs: rigs.ok ? rigs.data : [],
    rigsError: rigs.ok ? null : rigs.failure,
    accountingMode: mode.ok ? mode.data : null,
    modeError: mode.ok ? null : mode.failure,
    fetchedAt: new Date().toISOString(),
  };
};
