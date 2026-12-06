import type { SessionUser } from "@/lib/auth";
import type { OpsViewer } from "@/components/ops/types";

const AUTH_ORIGIN = process.env.GLYPH_AUTH_ORIGIN ?? "http://auth:8080";
const DEFAULT_OPS_HOST = "ops.pool.glyphq.org";
const SESSION_TIMEOUT_MS = 4_000;

type HeaderSource = { get(name: string): string | null };

export type OpsAuthResult =
  | { ok: true; viewer: OpsViewer }
  | { ok: false; status: 403; reason: "no_session" | "not_allowlisted" | "session_check_failed" };

function stripPort(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return "";
  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    return end === -1 ? trimmed : trimmed.slice(1, end);
  }
  return trimmed.replace(/:\d+$/, "");
}

function normalizeConfiguredHost(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.includes("://")) {
    try {
      return stripPort(new URL(trimmed).host);
    } catch {
      return "";
    }
  }
  return stripPort(trimmed);
}

/**
 * Hostnames allowed to serve the operator console. The edge routes
 * ops.pool.glyphq.org into this app; every other hostname is denied.
 * Override with OPS_HOSTS (comma-separated) for a staging hostname.
 */
export function opsHosts(): string[] {
  const raw = process.env.OPS_HOSTS ?? process.env.OPS_HOST ?? DEFAULT_OPS_HOST;
  return raw
    .split(",")
    .map(normalizeConfiguredHost)
    .filter((host) => host.length > 0);
}

export function requestHost(headers: HeaderSource): string {
  const forwarded = headers.get("x-forwarded-host");
  const raw = forwarded ? forwarded.split(",")[0] : headers.get("host");
  return stripPort(raw ?? "");
}

export function isOpsHost(headers: HeaderSource): boolean {
  const host = requestHost(headers);
  return host.length > 0 && opsHosts().includes(host);
}

/**
 * OPS_ALLOWED_USERS holds comma-separated BetterAuth usernames or emails.
 * An empty list denies everyone: the console fails closed.
 */
export function opsAllowedUsers(): string[] {
  return (process.env.OPS_ALLOWED_USERS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.length > 0);
}

export function isAllowlisted(user: SessionUser): boolean {
  const allowed = new Set(opsAllowedUsers());
  if (allowed.size === 0) return false;

  const username = user.username?.trim().toLowerCase();
  const email = user.email?.trim().toLowerCase();
  return Boolean(
    (username && allowed.has(username)) || (email && allowed.has(email)),
  );
}

function parseSessionUser(payload: unknown): SessionUser | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  const raw = record.user;
  if (typeof raw !== "object" || raw === null) return null;

  const user = raw as Record<string, unknown>;
  if (typeof user.id !== "string" || typeof user.email !== "string") return null;

  return {
    id: user.id,
    email: user.email,
    name: typeof user.name === "string" ? user.name : null,
    username: typeof user.username === "string" ? user.username : null,
    displayUsername:
      typeof user.displayUsername === "string" ? user.displayUsername : null,
    role: typeof user.role === "string" ? user.role : null,
    image: typeof user.image === "string" ? user.image : null,
  };
}

/**
 * Read the BetterAuth session server-side. The cookie is forwarded to the auth
 * service; no session token or password ever reaches the browser code.
 */
async function readSession(headers: HeaderSource): Promise<SessionUser | null> {
  const cookie = headers.get("cookie");
  if (!cookie) return null;

  try {
    const response = await fetch(`${AUTH_ORIGIN.replace(/\/+$/, "")}/api/auth/get-session`, {
      method: "GET",
      headers: { accept: "application/json", cookie },
      cache: "no-store",
      signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return parseSessionUser(await response.json().catch(() => null));
  } catch {
    return null;
  }
}

export async function requireOpsViewer(headers: HeaderSource): Promise<OpsAuthResult> {
  if (!isOpsHost(headers)) {
    return { ok: false, status: 403, reason: "no_session" };
  }

  const user = await readSession(headers);
  if (!user) return { ok: false, status: 403, reason: "no_session" };
  if (!isAllowlisted(user)) return { ok: false, status: 403, reason: "not_allowlisted" };

  return {
    ok: true,
    viewer: {
      id: user.id,
      email: user.email,
      username: user.username ?? null,
      name: user.name ?? null,
    },
  };
}
