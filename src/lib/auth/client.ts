import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/svelte';
import { PUBLIC_API_BASE_URL } from '$env/static/public';

/**
 * One shared better-auth browser client. Every request is credentialed so the
 * pool can set and receive its HttpOnly session cookie.
 */
export const authClient = createAuthClient({
  baseURL: PUBLIC_API_BASE_URL,
  plugins: [usernameClient()],
  fetchOptions: {
    credentials: 'include',
  },
});
