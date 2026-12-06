"use client";

import { useQuery } from "@tanstack/react-query";
import type { OpsStatus } from "@/components/ops/types";

export class OpsApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OpsApiError";
    this.status = status;
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 240) };
  }
}

async function getOpsStatus(signal?: AbortSignal): Promise<OpsStatus> {
  const response = await fetch("/api/app/ops/status", {
    credentials: "include",
    cache: "no-store",
    headers: { accept: "application/json" },
    signal,
  });
  const body = await readJson(response);
  if (!response.ok) {
    const error = (body ?? {}) as { detail?: string; error?: string; message?: string };
    throw new OpsApiError(
      response.status,
      error.detail ?? error.error ?? error.message ?? `Ops API failed (HTTP ${response.status}).`,
    );
  }
  return body as OpsStatus;
}

export function useOpsStatus(initialData?: OpsStatus) {
  return useQuery({
    queryKey: ["ops-status"],
    queryFn: ({ signal }) => getOpsStatus(signal),
    initialData,
    initialDataUpdatedAt: initialData ? Date.parse(initialData.generated_at) : undefined,
    staleTime: 5_000,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    retry: 0,
  });
}
