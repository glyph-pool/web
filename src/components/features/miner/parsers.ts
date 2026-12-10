import { isRecord } from "./guards";
import type {
  IssuedRig,
  Overview,
  OverviewMiner,
  OverviewPool,
  Rig,
  RigTelemetry,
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
        if (!isRecord(device)) return [];
        const id = requiredString(device.id);
        const rate = requiredString(device.hashesPerSecond);
        return id && rate && Number.isFinite(Number(rate)) ? [{ id, hashesPerSecond: rate }] : [];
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
    backend,
    threads,
    jobId,
    shares,
    state,
    errorCode: optionalString(value.errorCode),
    errorMessage: optionalString(value.errorMessage),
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
