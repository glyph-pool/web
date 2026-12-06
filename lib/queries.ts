"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ApiErrorBody,
  BallotChoice,
  BallotResponse,
  Inventory,
  PoolActivity,
  PoolSummary,
  ProposalsResponse,
  ReleaseMetadata,
  Tally,
} from "@/lib/types";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 400) };
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    cache: "no-store",
    headers: { accept: "application/json" },
    signal,
  });
  const body = await readJson(response);
  if (!response.ok) {
    const error = (body ?? {}) as ApiErrorBody;
    throw new ApiError(
      response.status,
      error.detail ?? error.error ?? error.message ?? `Request failed (HTTP ${response.status}).`,
    );
  }
  return body as T;
}

export function usePoolSummary(enabled = true) {
  return useQuery({
    queryKey: ["pool-summary"],
    queryFn: ({ signal }) => getJson<PoolSummary>("/api/app/pool/summary", signal),
    enabled,
    staleTime: 8_000,
    refetchInterval: 15_000,
    retry: 0,
  });
}

export function usePoolActivity(enabled = true) {
  return useQuery({
    queryKey: ["pool-activity"],
    queryFn: ({ signal }) => getJson<PoolActivity>("/api/app/pool/activity", signal),
    enabled,
    staleTime: 5_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    retry: 0,
  });
}

export function useInventory(enabled: boolean) {
  return useQuery({
    queryKey: ["inventory"],
    queryFn: ({ signal }) => getJson<Inventory>("/api/app/inventory", signal),
    enabled,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function useProposals(enabled: boolean) {
  return useQuery({
    queryKey: ["proposals"],
    queryFn: ({ signal }) => getJson<ProposalsResponse>("/api/app/governance/proposals", signal),
    enabled,
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

export function useTally(proposalId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["tally", proposalId],
    queryFn: ({ signal }) =>
      getJson<Tally>(
        `/api/app/governance/proposals/${encodeURIComponent(proposalId ?? "")}/tally`,
        signal,
      ),
    enabled: enabled && Boolean(proposalId),
    staleTime: 8_000,
    refetchInterval: 15_000,
    retry: 0,
  });
}

export function useDownloadMetadata() {
  return useQuery({
    queryKey: ["downloads"],
    queryFn: ({ signal }) => getJson<ReleaseMetadata>("/api/app/downloads", signal),
    staleTime: 30 * 60_000,
    retry: 0,
  });
}

export function useCastBallot(proposalId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (choice: BallotChoice): Promise<BallotResponse> => {
      if (!proposalId) throw new ApiError(400, "Choose a proposal first.");
      const response = await fetch(
        `/api/app/governance/proposals/${encodeURIComponent(proposalId)}/ballot`,
        {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ choice }),
        },
      );
      const body = await readJson(response);
      if (!response.ok) {
        const error = (body ?? {}) as ApiErrorBody;
        throw new ApiError(
          response.status,
          error.detail ?? error.error ?? error.message ?? `Ballot not recorded (HTTP ${response.status}).`,
        );
      }
      return body as BallotResponse;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tally", proposalId] });
      void queryClient.invalidateQueries({ queryKey: ["proposals"] });
    },
  });
}
