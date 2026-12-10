"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type PublicStatus = {
  status?: string;
  service?: string;
  version?: string;
  environment?: string;
};

type State = "checking" | "online" | "degraded" | "offline" | "unavailable";

async function readStatus(signal: AbortSignal): Promise<{ state: State; body: PublicStatus | null }> {
  try {
    const response = await fetch("/api/v1/public/status", {
      headers: { accept: "application/json" },
      signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
      cache: "no-store",
    });
    if (!response.ok) return { state: "unavailable", body: null };
    const body = (await response.json()) as PublicStatus;
    if (typeof body?.status !== "string") return { state: "unavailable", body: null };
    const state: State =
      body.status === "ok" ? "online" : body.status === "degraded" ? "degraded" : "offline";
    return { state, body };
  } catch {
    if (signal.aborted) return { state: "checking", body: null };
    return { state: "unavailable", body: null };
  }
}

const toneClass: Record<State, string> = {
  checking: "",
  online: "pixel-status-ok",
  degraded: "pixel-status-warn",
  offline: "pixel-status-bad",
  unavailable: "",
};

/** Live pool status from the same-origin proxy. Fails closed to "unavailable". */
export function PoolStatus({
  showVersion = false,
  className,
}: {
  showVersion?: boolean;
  className?: string;
}) {
  const [state, setState] = useState<State>("checking");
  const [report, setReport] = useState<PublicStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const refresh = async () => {
      const next = await readStatus(controller.signal);
      if (controller.signal.aborted) return;
      setState(next.state);
      setReport(next.body);
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      controller.abort();
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const label =
    state === "checking"
      ? "Checking pool"
      : state === "unavailable"
        ? "Pool status unavailable"
        : `Pool ${report?.status ?? "unknown"}${showVersion && report?.version ? ` · v${report.version}` : ""}`;

  return (
    <span className={cn("pixel-status", toneClass[state], className)}>
      <span className="truncate" aria-live="polite">
        {label}
      </span>
    </span>
  );
}
