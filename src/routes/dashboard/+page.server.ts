import { requirePoolSession } from '$lib/auth/guard';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request, url }) => {
  const { username } = await requirePoolSession(fetch, request, url.pathname);
  return { username };
};
