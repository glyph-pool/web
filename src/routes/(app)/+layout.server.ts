import { requirePoolSession } from '$lib/auth/guard';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ fetch, request, url, setHeaders }) => {
  const { username, session } = await requirePoolSession(fetch, request, url.pathname);
  const user = session.user as typeof session.user & {
    role?: string;
    createdAt?: string | Date;
  };

  setHeaders({ 'cache-control': 'private, no-store' });

  return {
    account: {
      username,
      role: typeof user.role === 'string' && user.role.length > 0 ? user.role : 'user',
      createdAt: user.createdAt ?? null,
    },
    sessionExpiresAt: session.session?.expiresAt ?? null,
  };
};
