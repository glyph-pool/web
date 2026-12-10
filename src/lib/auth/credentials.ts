/**
 * Account rules shared by the sign-in and registration forms. The pool's
 * better-auth username plugin remains the source of truth; these checks give
 * the browser immediate feedback and mirror its documented defaults.
 */

export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 24;
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;
export const SYNTHETIC_EMAIL_DOMAIN = "id.glyph-pool.invalid";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;

/** The pool normalizes usernames to lowercase by default. */
export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

/** Returns a human-readable problem, or `null` when the username is valid. */
export function validateUsername(input: string): string | null {
  const username = input.trim();
  if (username.length === 0) return "Enter a username.";
  if (username.length < MIN_USERNAME_LENGTH) {
    return `Username must be at least ${MIN_USERNAME_LENGTH} characters.`;
  }
  if (username.length > MAX_USERNAME_LENGTH) {
    return `Username must be at most ${MAX_USERNAME_LENGTH} characters.`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "Use only letters, numbers, and underscores.";
  }
  return null;
}

/** Returns a human-readable problem, or `null` when the password is valid. */
export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

/**
 * Accounts are username-first, so the required email field is a deterministic
 * address in the reserved `.invalid` top-level domain. It can never receive
 * mail and is never displayed as contact information.
 */
export function syntheticEmail(input: string): string {
  return `${normalizeUsername(input)}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

/**
 * Only allow same-origin absolute paths so a `redirectTo` value cannot send the
 * browser to another host. Returns `fallback` for anything else.
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\") || value.includes("\n") || value.includes("\r")) return fallback;
  return value;
}
