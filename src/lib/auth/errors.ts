/**
 * Turn better-auth client failures into copy the forms can show. Field-level
 * details stay deliberately vague on sign-in so the form never reveals whether
 * a username exists.
 */

export type AuthFailure = {
  status?: number;
  message?: string;
};

function messageOr(error: AuthFailure | null | undefined, fallback: string): string {
  const message = error?.message?.trim();
  return message && message.length > 0 ? message : fallback;
}

export function signInFailureMessage(error: AuthFailure | null | undefined): string {
  if (!error) return "Sign in failed. Try again.";
  if (error.status === 0)
    return "Could not reach the pool API. Check your connection and try again.";
  if (error.status === 401) return "Invalid username or password.";
  if (error.status === 403) return "Sign in was blocked. Complete the verification and try again.";
  if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
  return messageOr(error, "Sign in failed. Try again.");
}

export function signUpFailureMessage(error: AuthFailure | null | undefined): string {
  if (!error) return "Account creation failed. Try again.";
  if (error.status === 0)
    return "Could not reach the pool API. Check your connection and try again.";
  if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
  return messageOr(error, "Account creation failed. Try again.");
}

export function signOutFailureMessage(error: AuthFailure | null | undefined): string {
  if (!error) return "Sign out failed. Try again.";
  if (error.status === 0) return "Could not reach the pool API to sign out.";
  return messageOr(error, "Sign out failed. Try again.");
}
