import type {
  Rig,
  RigDevice,
  RigTelemetryDetails,
} from "@/components/features/miner/types";

export const DASH = "—";

export type WorkerSelection = { aggregate: true; rig: null } | { aggregate: false; rig: Rig };

export interface DashboardDevice {
  workerName: string;
  device: RigDevice;
}

/** Resolve `?worker=` against the account's rigs without inventing a worker. */
export function resolveSelection(
  rigs: Rig[],
  raw: string | string[] | undefined,
): WorkerSelection {
  const requested = typeof raw === "string" ? raw : null;
  if (requested === "all") return { aggregate: true, rig: null };
  if (requested !== null) {
    const found = rigs.find((rig) => rig.id === requested);
    if (found) return { aggregate: false, rig: found };
  }
  const firstActive = rigs.find((rig) => rig.revokedAt === null);
  return firstActive ? { aggregate: false, rig: firstActive } : { aggregate: true, rig: null };
}

/** Reported hashrate as a number, or null when the worker did not report one. */
export function reportedHashrate(selection: WorkerSelection, rigs: Rig[]): number | null {
  if (selection.rig) {
    const raw = selection.rig.telemetry?.hashesPerSecond;
    if (raw === undefined) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  return reportedCounters(rigs.filter((rig) => rig.revokedAt === null)).hashrate;
}

interface Counters {
  hashrate: number | null;
  submitted: number | null;
  accepted: number | null;
  rejected: number | null;
}

function reportedCounters(rigs: Rig[]): Counters {
  let hashrate = 0;
  let hasHashrate = false;
  let submitted = 0;
  let accepted = 0;
  let rejected = 0;
  let hasShares = false;
  for (const rig of rigs) {
    const telemetry = rig.telemetry;
    if (!telemetry) continue;
    const rate = Number(telemetry.hashesPerSecond);
    if (Number.isFinite(rate) && rate >= 0) {
      hashrate += rate;
      hasHashrate = true;
    }
    if (telemetry.shares) {
      submitted += telemetry.shares.submitted;
      accepted += telemetry.shares.accepted;
      rejected += telemetry.shares.rejected;
      hasShares = true;
    }
  }
  return {
    hashrate: hasHashrate ? hashrate : null,
    submitted: hasShares ? submitted : null,
    accepted: hasShares ? accepted : null,
    rejected: hasShares ? rejected : null,
  };
}

export interface DashboardSummary extends Counters {
  state: string | null;
  lastSeenAt: string | null;
  error: string | null;
  errorDetail: string | null;
}

export function summarize(selection: WorkerSelection, rigs: Rig[]): DashboardSummary {
  if (selection.rig) {
    const rig = selection.rig;
    const telemetry = rig.telemetry;
    return {
      hashrate: reportedHashrate(selection, rigs),
      submitted: telemetry?.shares?.submitted ?? null,
      accepted: telemetry?.shares?.accepted ?? null,
      rejected: telemetry?.shares?.rejected ?? null,
      state: telemetry?.state ?? null,
      lastSeenAt: rig.lastSeenAt,
      error: telemetry?.errorCode ?? null,
      errorDetail: telemetry?.errorMessage ?? null,
    };
  }
  const counters = reportedCounters(rigs.filter((rig) => rig.revokedAt === null));
  const states = new Set(
    rigs
      .filter((rig) => rig.revokedAt === null)
      .map((rig) => rig.telemetry?.state)
      .filter((state): state is NonNullable<typeof state> => state !== null && state !== undefined),
  );
  const errorRigs = rigs.filter(
    (rig) => rig.revokedAt === null && (rig.telemetry?.errorCode || rig.telemetry?.state === "error"),
  );
  const lastSeenAt = rigs
    .filter((rig) => rig.revokedAt === null)
    .map((rig) => rig.lastSeenAt)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1) ?? null;
  return {
    ...counters,
    state: states.size === 0 ? null : states.size === 1 ? [...states][0] ?? null : "mixed",
    lastSeenAt,
    error:
      errorRigs.length > 0
        ? `${errorRigs.length} worker${errorRigs.length === 1 ? "" : "s"}`
        : null,
    errorDetail: null,
  };
}

/**
 * Operational details for the selected worker. For "all workers" the reported
 * values are combined: counters are summed, uptime and RTT take the maximum,
 * the deadline takes the soonest, and descriptive fields survive only when
 * every reporting worker agrees. Nothing is filled in when nothing reported.
 */
export function detailsFor(
  selection: WorkerSelection,
  rigs: Rig[],
): RigTelemetryDetails | null {
  if (selection.rig) return selection.rig.telemetry?.details ?? null;
  const reported = rigs
    .filter((rig) => rig.revokedAt === null)
    .map((rig) => rig.telemetry?.details)
    .filter((details): details is RigTelemetryDetails => details != null);
  if (reported.length === 0) return null;
  return aggregateDetails(reported);
}

function commonReported<T>(values: (T | null)[]): T | null {
  const first = values.find((value): value is T => value !== null);
  if (first === undefined) return null;
  return values.every((value) => value === null || value === first) ? first : null;
}

function sumReported(values: (number | null)[]): number | null {
  let total: number | null = null;
  for (const value of values) {
    if (value === null) continue;
    total = (total ?? 0) + value;
  }
  return total;
}

function maxReported(values: (number | null)[]): number | null {
  let max: number | null = null;
  for (const value of values) {
    if (value === null) continue;
    if (max === null || value > max) max = value;
  }
  return max;
}

function minReported(values: (number | null)[]): number | null {
  let min: number | null = null;
  for (const value of values) {
    if (value === null) continue;
    if (min === null || value < min) min = value;
  }
  return min;
}

/** Highest decimal score, keeping the reported string verbatim. */
function maxScore(values: (string | null)[]): string | null {
  let best: { raw: string; value: number } | null = null;
  for (const raw of values) {
    if (raw === null) continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    if (best === null || value > best.value) best = { raw, value };
  }
  return best?.raw ?? null;
}

type ShareDetails = NonNullable<RigTelemetryDetails["shares"]>;

function aggregateShares(values: (ShareDetails | null)[]): ShareDetails | null {
  const reported = values.filter((value): value is ShareDetails => value !== null);
  if (reported.length === 0) return null;
  return {
    inflight: sumReported(reported.map((value) => value.inflight)),
    queued: sumReported(reported.map((value) => value.queued)),
    stale: sumReported(reported.map((value) => value.stale)),
    duplicates: sumReported(reported.map((value) => value.duplicates)),
    providerPending: sumReported(reported.map((value) => value.providerPending)),
  };
}

function aggregateDetails(details: RigTelemetryDetails[]): RigTelemetryDetails {
  return {
    algorithm: commonReported(details.map((value) => value.algorithm)),
    endpoint: commonReported(details.map((value) => value.endpoint)),
    uptimeSeconds: maxReported(details.map((value) => value.uptimeSeconds)),
    attempts: sumReported(details.map((value) => value.attempts)),
    candidates: sumReported(details.map((value) => value.candidates)),
    bestScore: maxScore(details.map((value) => value.bestScore)),
    shares: aggregateShares(details.map((value) => value.shares)),
    jobDeadline: minReported(details.map((value) => value.jobDeadline)),
    phase: commonReported(details.map((value) => value.phase)),
    poolThreshold: commonReported(details.map((value) => value.poolThreshold)),
    networkThreshold: commonReported(details.map((value) => value.networkThreshold)),
    rttMs: maxReported(details.map((value) => value.rttMs)),
  };
}

export function devicesFor(selection: WorkerSelection, rigs: Rig[]): DashboardDevice[] {
  const source = selection.rig ? [selection.rig] : rigs.filter((rig) => rig.revokedAt === null);
  return source.flatMap((rig) =>
    (rig.telemetry?.devices ?? []).map((device) => ({
      workerName: rig.name,
      device,
    })),
  );
}

/** The protocol's documented ids are `cpu`, `gpu0`, `gpu1`, … */
export function deviceKind(device: RigDevice): "cpu" | "gpu" | null {
  if (device.kind) return device.kind;
  if (device.id.startsWith("cpu")) return "cpu";
  if (device.id.startsWith("gpu")) return "gpu";
  return null;
}

export function epochForCredits(
  selection: WorkerSelection,
  rigs: Rig[],
  poolEpoch: number | null,
): number | null {
  if (selection.rig) {
    return selection.rig.telemetry?.epoch ?? poolEpoch;
  }
  let latest: number | null = null;
  for (const rig of rigs) {
    const epoch = rig.telemetry?.epoch;
    if (epoch !== undefined && (latest === null || epoch > latest)) latest = epoch;
  }
  return latest ?? poolEpoch;
}
