import { isRecord } from "./guards";
import type {
  IssuedRig,
  Overview,
  OverviewMiner,
  OverviewPool,
  Rig,
  RigDevice,
  RigShareDetails,
  RigTelemetry,
  RigTelemetryDetails,
  RigTelemetryLane,
} from "./types";

const RIG_TOKEN_PATTERN = /^gpr_[A-Za-z0-9_-]{43}$/;

function requiredString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function optionalTimestamp(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

function nonNegativeInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function optionalFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseDevice(value: unknown): RigDevice | null {
  if (!isRecord(value)) return null;
  const id = requiredString(value.id);
  const hashesPerSecond = requiredString(value.hashesPerSecond);
  if (!id || !hashesPerSecond || !Number.isFinite(Number(hashesPerSecond))) return null;
  return {
    id,
    hashesPerSecond,
    kind: value.kind === "cpu" || value.kind === "gpu" ? value.kind : null,
    model: optionalString(value.model),
    utilizationPercent: optionalFiniteNumber(value.utilizationPercent),
    temperatureC: optionalFiniteNumber(value.temperatureC),
    powerW: optionalFiniteNumber(value.powerW),
    fanPercent: optionalFiniteNumber(value.fanPercent),
    fanRpm: optionalFiniteNumber(value.fanRpm),
    coreClockMhz: optionalFiniteNumber(value.coreClockMhz),
    memoryClockMhz: optionalFiniteNumber(value.memoryClockMhz),
    memoryUsedMb: optionalFiniteNumber(value.memoryUsedMb),
    memoryTotalMb: optionalFiniteNumber(value.memoryTotalMb),
    threads:
      typeof value.threads === "number" && Number.isInteger(value.threads) && value.threads > 0
        ? value.threads
        : null,
  };
}

/** Decimal strings such as scores and thresholds, validated without coercion. */
function optionalDecimalString(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) return null;
  return Number.isFinite(Number(value)) ? value : null;
}

function parseShareDetails(value: unknown): RigShareDetails | null {
  if (!isRecord(value)) return null;
  const shares: RigShareDetails = {
    inflight: nonNegativeInteger(value.inflight),
    queued: nonNegativeInteger(value.queued),
    stale: nonNegativeInteger(value.stale),
    duplicates: nonNegativeInteger(value.duplicates),
    providerPending: nonNegativeInteger(value.providerPending),
  };
  return Object.values(shares).some((count) => count !== null) ? shares : null;
}

function parseDetails(value: unknown): RigTelemetryDetails | null {
  if (!isRecord(value)) return null;
  const phase =
    value.phase === "open" ||
    value.phase === "mining" ||
    value.phase === "closing" ||
    value.phase === "closed"
      ? value.phase
      : null;
  return {
    algorithm: optionalString(value.algorithm),
    endpoint: optionalString(value.endpoint),
    uptimeSeconds:
      typeof value.uptimeSeconds === "number" &&
      Number.isFinite(value.uptimeSeconds) &&
      value.uptimeSeconds >= 0
        ? value.uptimeSeconds
        : null,
    attempts: nonNegativeInteger(value.attempts),
    candidates: nonNegativeInteger(value.candidates),
    bestScore: optionalDecimalString(value.bestScore),
    shares: parseShareDetails(value.shares),
    jobDeadline: nonNegativeInteger(value.jobDeadline),
    phase,
    poolThreshold: optionalDecimalString(value.poolThreshold),
    networkThreshold: optionalDecimalString(value.networkThreshold),
    rttMs:
      typeof value.rttMs === "number" && Number.isFinite(value.rttMs) && value.rttMs >= 0
        ? value.rttMs
        : null,
  };
}

function parseLane(value: unknown): RigTelemetryLane | null {
  if (!isRecord(value)) return null;
  const lane = value.lane;
  const hashesPerSecond = requiredString(value.hashesPerSecond);
  const updatedAt = optionalTimestamp(value.updatedAt);
  if (
    typeof lane !== "number" ||
    !Number.isInteger(lane) ||
    lane < 0 ||
    hashesPerSecond === null ||
    !Number.isFinite(Number(hashesPerSecond)) ||
    updatedAt === null
  ) {
    return null;
  }
  const state =
    value.state === "running" || value.state === "idle" || value.state === "error"
      ? value.state
      : null;
  return {
    lane,
    identity: optionalString(value.identity),
    jobId: optionalString(value.jobId),
    state,
    hashesPerSecond,
    updatedAt,
  };
}

function parseTelemetry(value: unknown): RigTelemetry | null {
  if (!isRecord(value)) return null;
  const epoch = value.epoch;
  const sampledAt = optionalTimestamp(value.sampledAt);
  const windowMs = value.windowMs;
  const hashesPerSecond = requiredString(value.hashesPerSecond);
  if (
    typeof epoch !== "number" ||
    !Number.isInteger(epoch) ||
    sampledAt === null ||
    typeof windowMs !== "number" ||
    !Number.isInteger(windowMs) ||
    windowMs <= 0 ||
    hashesPerSecond === null ||
    !Number.isFinite(Number(hashesPerSecond))
  ) {
    return null;
  }
  const devices = Array.isArray(value.devices)
    ? value.devices.flatMap((device) => {
        const parsed = parseDevice(device);
        return parsed ? [parsed] : [];
      })
    : [];
  const lanes = Array.isArray(value.lanes)
    ? value.lanes.flatMap((lane) => {
        const parsed = parseLane(lane);
        return parsed ? [parsed] : [];
      })
    : [];
  const backend =
    value.backend === "cpu" || value.backend === "gpu" || value.backend === "auto"
      ? value.backend
      : null;
  const threads =
    typeof value.threads === "number" && Number.isInteger(value.threads) && value.threads > 0
      ? value.threads
      : null;
  const jobId = optionalString(value.jobId);
  const shares = isRecord(value.shares)
    ? {
        submitted: nonNegativeInteger(value.shares.submitted) ?? 0,
        accepted: nonNegativeInteger(value.shares.accepted) ?? 0,
        rejected: nonNegativeInteger(value.shares.rejected) ?? 0,
      }
    : null;
  const state =
    value.state === "running" || value.state === "idle" || value.state === "error"
      ? value.state
      : null;
  return {
    epoch,
    sampledAt,
    windowMs,
    hashesPerSecond,
    devices,
    lanes,
    backend,
    threads,
    jobId,
    shares,
    state,
    errorCode: optionalString(value.errorCode),
    errorMessage: optionalString(value.errorMessage),
    details: parseDetails(value.details),
  };
}

export function parseRig(value: unknown): Rig | null {
  if (!isRecord(value)) return null;
  const id = requiredString(value.id);
  const name = requiredString(value.name);
  const tokenPrefix = requiredString(value.tokenPrefix);
  if (!id || !name || !tokenPrefix) return null;

  return {
    id,
    name,
    tokenPrefix,
    createdAt: optionalTimestamp(value.createdAt),
    lastSeenAt: optionalTimestamp(value.lastSeenAt),
    revokedAt: optionalTimestamp(value.revokedAt),
    rotatedAt: optionalTimestamp(value.rotatedAt),
    mode:
      value.mode === "solo" || value.mode === "pplns"
        ? value.mode
        : null,
    telemetry: value.telemetry === null ? null : parseTelemetry(value.telemetry),
    // Live status and miner version are not part of the rig listing.
  };
}

export function parseOverview(value: unknown): Overview | null {
  if (!isRecord(value)) return null;

  const user = value.user;
  if (!isRecord(user)) return null;
  const username = requiredString(user.username);
  if (!username) return null;

  const session = isRecord(value.session) ? value.session : null;
  const poolRecord = isRecord(value.pool) ? value.pool : null;
  const minerRecord = isRecord(value.miner) ? value.miner : null;

  const miner: OverviewMiner | null =
    minerRecord && typeof minerRecord.displayName === "string"
      ? {
          displayName: minerRecord.displayName,
          createdAt: optionalTimestamp(minerRecord.createdAt),
        }
      : null;

  const pool: OverviewPool = {
    status: optionalString(poolRecord?.status),
    version: optionalString(poolRecord?.version),
    environment: optionalString(poolRecord?.environment),
  };

  return {
    user: {
      id: optionalString(user.id),
      username,
      displayUsername: optionalString(user.displayUsername),
      role: optionalString(user.role),
      createdAt: optionalTimestamp(user.createdAt),
    },
    miner,
    miners:
      typeof value.miners === "number" && Number.isInteger(value.miners) && value.miners >= 0
        ? value.miners
        : null,
    session: { expiresAt: optionalTimestamp(session?.expiresAt) },
    pool,
  };
}

export function parseRigList(value: unknown): Rig[] | null {
  if (!isRecord(value) || !Array.isArray(value.rigs)) return null;
  const rigs: Rig[] = [];
  for (const item of value.rigs) {
    const rig = parseRig(item);
    if (!rig) return null;
    rigs.push(rig);
  }
  return rigs;
}

export function parseIssuedRig(value: unknown): IssuedRig | null {
  if (!isRecord(value)) return null;
  const rig = parseRig(value.rig);
  const token = typeof value.token === "string" ? value.token : "";
  if (!rig || !RIG_TOKEN_PATTERN.test(token)) return null;
  return { rig, token };
}

export function parseSingleRig(value: unknown): Rig | null {
  if (!isRecord(value)) return null;
  return parseRig(value.rig);
}

export function parseEmpty(value: unknown): true | null {
  return value === null ? true : null;
}
