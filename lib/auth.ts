export type SessionUser = {
  id: string;
  email: string;
  name?: string | null;
  username?: string | null;
  displayUsername?: string | null;
  role?: string | null;
  image?: string | null;
};

export const AFTER_AUTH = "/dashboard";

/**
 * Only same-origin, absolute paths are returned. This blocks `//evil.example`,
 * backslash tricks, encoded protocol-relative URLs and auth-page loops.
 */
export function safeNextPath(raw: string | null | undefined, fallback = AFTER_AUTH): string {
  if (!raw) return fallback;

  let candidate = raw.trim();
  if (!candidate) return fallback;

  try {
    candidate = decodeURIComponent(candidate);
  } catch {
    return fallback;
  }

  if (!candidate.startsWith("/")) return fallback;
  if (candidate.startsWith("//") || candidate.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return fallback;

  const path = candidate.split(/[?#]/, 1)[0] ?? candidate;
  if (path === "/login" || path === "/signup") return fallback;

  return candidate;
}

export function loginHref(next: string = AFTER_AUTH): string {
  return `/login?next=${encodeURIComponent(safeNextPath(next))}`;
}

export function signupHref(next: string = AFTER_AUTH): string {
  return `/signup?next=${encodeURIComponent(safeNextPath(next))}`;
}

const PROVIDER_MESSAGE =
  "That sign-in provider is not configured on this deployment. Use username and password, or the other provider.";

export function authErrorMessage(payload: unknown, fallback = "Sign-in failed. Try again."): string {
  if (payload === null || payload === undefined) return fallback;
  if (typeof payload === "string") return payload.trim() || fallback;
  if (typeof payload !== "object") return fallback;

  const record = payload as Record<string, unknown>;
  const message = typeof record.message === "string" ? record.message.trim() : "";
  const error = typeof record.error === "string" ? record.error.trim() : "";
  const code = typeof record.code === "string" ? record.code : "";
  const haystack = `${code} ${message} ${error}`.toLowerCase();

  if (haystack.includes("provider_not_found") || haystack.includes("provider not found")) {
    return PROVIDER_MESSAGE;
  }
  if (
    haystack.includes("invalid_email_or_password") ||
    haystack.includes("invalid_username_or_password") ||
    haystack.includes("invalid email or password") ||
    haystack.includes("invalid username or password") ||
    haystack.includes("invalid credentials")
  ) {
    return "Incorrect username or password.";
  }
  if (haystack.includes("user_already_exists") || haystack.includes("user already exists")) {
    return "An account with that email already exists. Sign in instead.";
  }
  if (haystack.includes("username_is_already_taken") || haystack.includes("username is already taken")) {
    return "That username is already taken. Pick another one.";
  }
  if (haystack.includes("password_too_short") || haystack.includes("password too short")) {
    return "Password must be at least 8 characters.";
  }
  if (haystack.includes("invalid_email") || haystack.includes("invalid email")) {
    return "Enter a valid email address.";
  }
  if (message) return message;
  if (error) return error;
  return fallback;
}

export function displayName(user: SessionUser | null | undefined): string {
  if (!user) return "miner";
  const name = user.name?.trim();
  if (name) return name;
  const username = user.username?.trim();
  if (username) return username;
  return user.email.split("@")[0] || "miner";
}
