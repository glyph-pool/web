import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { upstreamCookie } from "@/lib/upstream-cookie";

export type PoolSession = {
  user: {
    id: string;
    username: string;
    displayUsername?: string | null;
    role?: string;
    createdAt?: string;
  };
  session?: { expiresAt?: string } | null;
};

function apiOrigin(): string | null {
  const origin = process.env.API_ORIGIN?.trim().replace(/\/+$/, "");
  return origin && origin.length > 0 ? origin : null;
}

export async function getPoolSession(): Promise<PoolSession | null> {
  const origin = apiOrigin();
  if (!origin) throw new Error("API_ORIGIN is not configured");
  const cookieHeader = upstreamCookie((await cookies()).toString());
  const response = await fetch(`${origin}/api/auth/get-session`, {
    headers: cookieHeader ? { cookie: cookieHeader } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) return null;
  return (await response.json().catch(() => null)) as PoolSession | null;
}

export async function requirePoolSession(redirectTo = "/dashboard"): Promise<PoolSession> {
  const session = await getPoolSession();
  if (!session?.user) {
    redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
  return session;
}

export function accountRole(session: PoolSession): string {
  const role = session.user.role;
  return typeof role === "string" && role.length > 0 ? role : "user";
}
