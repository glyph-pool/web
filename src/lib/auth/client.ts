import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/svelte';

/**
 * One shared better-auth browser client. Requests are same-origin: the SvelteKit
 * `/api/*` route proxies auth and `/v1` traffic to `API_ORIGIN`, so cookies are
 * host-only and no cross-origin CORS or cookie-domain configuration is needed.
 */
export const authClient = createAuthClient({
  plugins: [usernameClient()],
  fetchOptions: {
    credentials: 'include',
  },
});
