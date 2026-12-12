import { isRecord } from "../miner/guards";

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function integer(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}
function timestamp(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}
function record(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

export type OperatorLane = {
  lane: number;
  identity: string | null;
  jobId: string | null;
  state: string | null;
  hashesPerSecond: string | null;
  updatedAt: string | null;
};

export type OperatorTelemetry = {
  rigId: string;
  rigName: string;
  state: string | null;
  backend: string | null;
  threads: number | null;
  hashesPerSecond: string | null;
  epoch: number | null;
  jobId: string | null;
  accepted: number | null;
  rejected: number | null;
  updatedAt: string | null;
  lastSeenAt: string | null;
  revokedAt: string | null;
  lanes: OperatorLane[];
};

export type OperatorStatus = {
  generatedAt: string | null;
  process: { pid: number | null; bun: string | null; uptimeSeconds: number | null; rss: number | null; heapUsed: number | null };
  readiness: { ready: boolean; database: string | null; migrations: string | null; redis: string | null };
  runtime: { mode: string | null; reasons: string[]; provider: string | null; scorer: string | null; gateway: string | null };
  observability: { providerFetchedAt: string | null; gateway: { sessions: number | null; sharesReceived: number | null; pendingShares: number | null; backpressureEvents: number | null } | null };
  rigs: { total: number; active: number; revoked: number; seenLast5m: number };
  telemetry: OperatorTelemetry[];
  jobs: { currentEpoch: number | null; open: number; cancelled: number };
  shares: { total: number; pending: number; accepted: number; rejected: number; stale: number; blocked: number };
  provider: { assignments: number; liveAssignments: number; qualified: number; leases: number; activeLeases: number };
  engine: { nodes: number | null; lines: number | null; plans: number | null; episodes: number | null };
};

function parseLane(value: unknown): OperatorLane | null {
  const row = record(value);
  if (!row) return null;
  const lane = integer(row.lane);
  if (lane === null) return null;
  return {
    lane,
    identity: text(row.identity),
    jobId: text(row.jobId),
    state: text(row.state),
    hashesPerSecond: text(row.hashesPerSecond),
    updatedAt: timestamp(row.updatedAt),
  };
}

function parseTelemetry(value: unknown): OperatorTelemetry | null {
  const row = record(value);
  if (!row) return null;
  const rigId = text(row.rigId);
  const rigName = text(row.rigName);
  if (!rigId || !rigName) return null;
  return {
    rigId,
    rigName,
    state: text(row.state),
    backend: text(row.backend),
    threads: integer(row.threads),
    hashesPerSecond: text(row.hashesPerSecond),
    epoch: integer(row.epoch),
    jobId: text(row.jobId),
    accepted: integer(row.accepted),
    rejected: integer(row.rejected),
    updatedAt: text(row.updatedAt),
    lastSeenAt: text(row.lastSeenAt),
    revokedAt: text(row.revokedAt),
    lanes: Array.isArray(row.lanes)
      ? row.lanes.flatMap((lane) => {
          const parsed = parseLane(lane);
          return parsed ? [parsed] : [];
        })
      : [],
  };
}

export function parseOperatorStatus(value: unknown): OperatorStatus | null {
  const root = record(value);
  if (!root) return null;
  const processInfo = record(root.process);
  const memory = record(processInfo?.memory);
  const readiness = record(root.readiness);
  const checks = record(readiness?.checks);
  const runtime = record(root.runtime);
  const runtimeProvider = record(runtime?.provider);
  const runtimeScorer = record(runtime?.scorer);
  const runtimeGateway = record(runtime?.gateway);
  const observability = record(root.observability);
  const gateway = record(observability?.gateway);
  const rigs = record(root.rigs);
  const jobs = record(root.jobs);
  const shares = record(root.shares);
  const provider = record(root.provider);
  const engine = record(root.engine);
  if (!processInfo || !readiness || !checks || !runtime || !rigs || !jobs || !shares || !provider || !engine) {
    return null;
  }
  const telemetry = Array.isArray(root.telemetry)
    ? root.telemetry.map(parseTelemetry).filter((row): row is OperatorTelemetry => row !== null)
    : [];
  return {
    generatedAt: text(root.generatedAt),
    process: {
      pid: integer(processInfo.pid),
      bun: text(processInfo.bun),
      uptimeSeconds: integer(processInfo.uptimeSeconds),
      rss: integer(memory?.rss),
      heapUsed: integer(memory?.heapUsed),
    },
    readiness: {
      ready: readiness.ready === true,
      database: text(checks.database),
      migrations: text(checks.migrations),
      redis: text(checks.redis),
    },
    runtime: {
      mode: text(runtime.mode),
      reasons: Array.isArray(runtime.reasons) ? runtime.reasons.filter((reason): reason is string => typeof reason === "string") : [],
      provider: runtimeProvider?.running === true ? "running" : runtimeProvider?.configured === true ? "stopped" : "disabled",
      scorer: runtimeScorer?.ready === true ? "ready" : runtimeScorer?.ready === false ? "unavailable" : "unknown",
      gateway: runtimeGateway?.mounted === true ? "mounted" : "unmounted",
    },
    observability: {
      providerFetchedAt:
        typeof observability?.providerStateFetchedAt === "number"
          ? new Date(observability.providerStateFetchedAt).toISOString()
          : null,
      gateway: gateway
        ? {
            sessions: integer(gateway.sessions),
            sharesReceived: integer(gateway.sharesReceived),
            pendingShares: integer(gateway.pendingShares),
            backpressureEvents: integer(gateway.backpressureEvents),
          }
        : null,
    },
    rigs: {
      total: integer(rigs.total) ?? 0,
      active: integer(rigs.active) ?? 0,
      revoked: integer(rigs.revoked) ?? 0,
      seenLast5m: integer(rigs.seenLast5m) ?? 0,
    },
    telemetry,
    jobs: { currentEpoch: integer(jobs.currentEpoch), open: integer(jobs.open) ?? 0, cancelled: integer(jobs.cancelled) ?? 0 },
    shares: {
      total: integer(shares.total) ?? 0,
      pending: integer(shares.pending) ?? 0,
      accepted: integer(shares.accepted) ?? 0,
      rejected: integer(shares.rejected) ?? 0,
      stale: integer(shares.stale) ?? 0,
      blocked: integer(shares.blocked) ?? 0,
    },
    provider: {
      assignments: integer(provider.assignments) ?? 0,
      liveAssignments: integer(provider.liveAssignments) ?? 0,
      qualified: integer(provider.qualified) ?? 0,
      leases: integer(provider.leases) ?? 0,
      activeLeases: integer(provider.activeLeases) ?? 0,
    },
    engine: {
      nodes: integer(engine.nodes),
      lines: integer(engine.lines),
      plans: integer(engine.plans),
      episodes: integer(engine.episodes),
    },
  };
}
