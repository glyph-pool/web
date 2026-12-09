import { redirect } from '@sveltejs/kit';
import { fetchOverview, fetchRigs } from '$lib/features/miner/api.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });

  const [overview, rigs] = await Promise.all([
    fetchOverview(fetch, request),
    fetchRigs(fetch, request),
  ]);

  if (!overview.ok && overview.failure.status === 401) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
  }
  if (!rigs.ok && rigs.failure.status === 401) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
  }

  return {
    overview: overview.ok ? overview.data : null,
    overviewError: overview.ok ? null : overview.failure,
    rigs: rigs.ok ? rigs.data : [],
    rigsError: rigs.ok ? null : rigs.failure,
  };
};
