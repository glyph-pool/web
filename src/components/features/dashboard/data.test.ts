import { describe, expect, it } from "vitest";

import type { Rig } from "@/components/features/miner/types";

import { summarize } from "./data";

function rig(partial: Partial<Rig> & Pick<Rig, "id" | "name">): Rig {
  return {
    tokenPrefix: "gpr_",
    createdAt: "2026-12-10T00:00:00.000Z",
    lastSeenAt: null,
    revokedAt: null,
    rotatedAt: null,
    mode: "solo",
    telemetry: null,
    ...partial,
  } as Rig;
}

describe("dashboard aggregate summary", () => {
  it("sums active worker rates and counters, and uses the newest last-seen", () => {
    const rigs = [
      rig({
        id: "a",
        name: "cpu",
        lastSeenAt: "2026-12-10T10:00:00.000Z",
        telemetry: {
          epoch: 243,
          sampledAt: "2026-12-10T10:00:00.000Z",
          windowMs: 1000,
          hashesPerSecond: "0.2",
          devices: [],
          backend: "cpu",
          threads: 2,
          jobId: "job-a",
          shares: { submitted: 357, accepted: 14, rejected: 343 },
          state: "running",
          errorCode: null,
          errorMessage: null,
          details: {
            attempts: 5,
            candidates: 0,
            shares: { inflight: 0, queued: 604, stale: 0, duplicates: 0, providerPending: 0 },
          },
        },
      }),
      rig({
        id: "b",
        name: "gpu",
        lastSeenAt: "2026-12-10T11:00:00.000Z",
        telemetry: {
          epoch: 243,
          sampledAt: "2026-12-10T11:00:00.000Z",
          windowMs: 1000,
          hashesPerSecond: "0.6",
          devices: [],
          backend: "gpu",
          threads: 11,
          jobId: "job-b",
          shares: { submitted: 0, accepted: 0, rejected: 0 },
          state: "running",
          errorCode: null,
          errorMessage: null,
          details: null,
        },
      }),
      rig({
        id: "revoked",
        name: "old",
        revokedAt: "2026-12-10T09:00:00.000Z",
        lastSeenAt: "2026-12-10T12:00:00.000Z",
        telemetry: {
          epoch: 243,
          sampledAt: "2026-12-10T12:00:00.000Z",
          windowMs: 1000,
          hashesPerSecond: "9",
          devices: [],
          backend: "cpu",
          threads: 1,
          jobId: null,
          shares: { submitted: 9, accepted: 9, rejected: 0 },
          state: "running",
          errorCode: null,
          errorMessage: null,
          details: null,
        },
      }),
    ];

    const summary = summarize({ aggregate: true, rig: null }, rigs);
    expect(summary.hashrate).toBeCloseTo(0.8);
    expect(summary.accepted).toBe(14);
    expect(summary.rejected).toBe(343);
    expect(summary.lastSeenAt).toBe("2026-12-10T11:00:00.000Z");
  });
});
