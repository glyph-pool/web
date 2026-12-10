import { isRecord } from "@/components/features/miner/guards";
import { poolGet } from "@/components/features/miner/pool-server";
import type { ApiResult } from "@/components/features/miner/types";

/** Network context the pool relays from Glyph, when it is configured. */
export interface DashboardNetwork {
  status: string | null;
  tick: number | null;
  epoch: number | null;
  stale: boolean | null;
  asOf: string | null;
}

/** Public pool context. Counts are pool-wide, never this account's. */
export interface DashboardPoolStats {
  status: string | null;
  version: string | null;
  environment: string | null;
  epoch: number | null;
  generatedAt: string | null;
  network: DashboardNetwork | null;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function optionalInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function optionalTimestamp(value: unknown): string | null {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null;
}

function parseNetwork(value: unknown): DashboardNetwork | null {
  if (!isRecord(value)) return null;
  return {
    status: optionalString(value.status),
    tick: optionalInteger(value.tick),
    epoch: optionalInteger(value.epoch),
    stale: typeof value.stale === "boolean" ? value.stale : null,
    asOf: optionalTimestamp(value.asOf),
  };
}

function parsePublicStats(value: unknown): DashboardPoolStats | null {
  if (!isRecord(value)) return null;
  return {
    status: optionalString(value.status),
    version: optionalString(value.version),
    environment: optionalString(value.environment),
    epoch: optionalInteger(value.epoch),
    generatedAt: optionalTimestamp(value.generatedAt),
    network: parseNetwork(value.network),
  };
}

export function fetchPublicStats(): Promise<ApiResult<DashboardPoolStats>> {
  return poolGet("/v1/public/stats", parsePublicStats);
}
