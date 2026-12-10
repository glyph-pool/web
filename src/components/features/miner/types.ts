/**
 * Pool API shapes consumed by the miner surfaces. Values are normalised from
 * the pool response; a missing or malformed optional value becomes `null` so
 * the UI can render it as unavailable instead of inventing a number.
 */

export interface RigTelemetry {
  epoch: number;
  sampledAt: string;
  windowMs: number;
  hashesPerSecond: string;
  devices: { id: string; hashesPerSecond: string }[];
  backend: "cpu" | "gpu" | "auto" | null;
  threads: number | null;
  jobId: string | null;
  shares: { submitted: number; accepted: number; rejected: number } | null;
  state: "running" | "idle" | "error" | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface Rig {
  id: string;
  name: string;
  tokenPrefix: string;
  createdAt: string | null;
  lastSeenAt: string | null;
  revokedAt: string | null;
  rotatedAt: string | null;
  /** Effective per-rig mode. The current API does not report it yet. */
  mode?: "solo" | "pplns" | null;
  /** Latest hashrate snapshot; `null` means the miner has not reported one. */
  telemetry?: RigTelemetry | null;
}

export interface OverviewUser {
  id: string | null;
  username: string;
  displayUsername: string | null;
  role: string | null;
  createdAt: string | null;
}

export interface OverviewMiner {
  displayName: string;
  createdAt: string | null;
}

export interface OverviewPool {
  status: string | null;
  version: string | null;
  environment: string | null;
}

export interface Overview {
  user: OverviewUser;
  miner: OverviewMiner | null;
  /** `null` means the pool did not report a count; it is not zero. */
  miners: number | null;
  session: { expiresAt: string | null };
  pool: OverviewPool;
}

export interface IssuedRig {
  rig: Rig;
  token: string;
}

export type ApiFailure = {
  status: number;
  code: string;
  message: string;
  requestId: string | null;
  retryAfterSeconds: number | null;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; failure: ApiFailure };

export type RigActionIntent = "create" | "rename" | "rotate" | "revoke";

export type RigActionSuccess =
  | {
      ok: true;
      intent: "create" | "rotate";
      rig: Rig;
      /** Present exactly once for create and rotate; never returned by list. */
      token: string;
      message: string;
    }
  | {
      ok: true;
      intent: "rename";
      rig: Rig;
      token: null;
      message: string;
    }
  | {
      ok: true;
      intent: "revoke";
      rig: null;
      rigId: string;
      token: null;
      message: string;
    };

export type RigActionFailure = {
  ok: false;
  intent: RigActionIntent;
  rigId: string | null;
  error: string;
  code: string;
  status: number;
  requestId: string | null;
  retryAfterSeconds: number | null;
};
