import { authClient } from './client';
import { signOutFailureMessage } from './errors';

/**
 * Revoke the pool session and clear the browser cookie. Returns an error
 * message on failure so the caller can show it instead of pretending the user
 * signed out.
 */
export async function signOutOfPool(): Promise<string | null> {
  try {
    const result = await authClient.signOut();
    if (result.error) return signOutFailureMessage(result.error);
    return null;
  } catch {
    return 'Could not reach the pool API to sign out.';
  }
}
