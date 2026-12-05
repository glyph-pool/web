"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { loginHref, type SessionUser } from "@/lib/auth";

export type GateState =
  | { status: "loading"; user: null; error: null }
  | { status: "authenticated"; user: SessionUser; error: null }
  | { status: "anonymous"; user: null; error: null }
  | { status: "error"; user: null; error: string };

export function useSessionGate(next = "/dashboard"): {
  state: GateState;
  signOut: () => Promise<void>;
  refresh: () => void;
} {
  const router = useRouter();
  const session = authClient.useSession();
  const redirecting = useRef(false);

  useEffect(() => {
    if (session.isPending) return;
    if (!session.data?.user) {
      if (redirecting.current) return;
      redirecting.current = true;
      router.replace(loginHref(next));
    }
  }, [next, router, session.data, session.isPending]);

  const rawExpiresAt = session.data?.session?.expiresAt;
  const expiresAt = rawExpiresAt ? new Date(rawExpiresAt).getTime() : null;

  useEffect(() => {
    if (!session.data?.user || expiresAt === null) return;

    let timer = 0;
    const check = () => {
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) {
        if (redirecting.current) return;
        redirecting.current = true;
        router.replace(loginHref(next));
        return;
      }
      timer = window.setTimeout(check, Math.min(remaining + 1000, 2_147_000_000));
    };

    check();
    return () => window.clearTimeout(timer);
  }, [expiresAt, next, router, session.data]);

  const state: GateState = session.isPending
    ? { status: "loading", user: null, error: null }
    : session.error
      ? { status: "error", user: null, error: session.error.message ?? "The auth service did not answer." }
      : session.data?.user
        ? { status: "authenticated", user: session.data.user, error: null }
        : { status: "anonymous", user: null, error: null };

  return {
    state,
    signOut: async () => {
      redirecting.current = true;
      await authClient.signOut().catch(() => undefined);
      router.replace("/");
      router.refresh();
    },
    refresh: () => {
      void session.refetch();
    },
  };
}
