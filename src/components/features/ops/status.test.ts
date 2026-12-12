import { describe, expect, it } from "vitest";

import { parseMiningOverview } from "./mining";
import { parseOperatorStatus } from "./status";

function status(overrides: Record<string, unknown> = {}) {
  return {
    generatedAt: "2026-12-12T10:00:00.000Z",
    process: { pid: 42, bun: "1.4.5", uptimeSeconds: 90 },
    readiness: {
      ready: true,
      checks: { database: "ok", migrations: "ok", redis: "ok" },
    },
    runtime: { mode: "running", reasons: [] },
    observability: {},
    rigs: { total: 1, active: 1, revoked: 0, seenLast5m: 1 },
    telemetry: [],
    jobs: { currentEpoch: 7, open: 1, cancelled: 0 },
    shares: { total: 3, pending: 0, accepted: 1, rejected: 2, stale: 0, blocked: 0 },
    provider: { assignments: 1, liveAssignments: 1, qualified: 1, leases: 0, activeLeases: 0 },
    ...overrides,
  };
}

describe("operator status parser", () => {
  it("accepts a response without engine tables", () => {
    const parsed = parseOperatorStatus(status());
    expect(parsed).not.toBeNull();
    expect(parsed?.provider.qualified).toBe(1);
    expect(parsed).not.toHaveProperty("engine");
  });
});

function mining(overrides: Record<string, unknown> = {}) {
  return {
    epoch: 7,
    identities: [],
    candidates: [],
    progress: { jobs: 3, shares: 5, accepted: 1, pending: 0, rejected: 4, blocked: 0, qualifiedIdentities: 2 },
    scores: { min: "1", average: "2", max: "3" },
    records: {
      poolAccepted: 4,
      providerAccepted: 3,
      onchain: 2,
      recordCandidates: 6,
      records: 2,
      acceptedLastHour: 1,
      recordsLastHour: 1,
    },
    generatedAt: "2026-12-12T10:00:00.000Z",
    ...overrides,
  };
}

describe("mining records fixture", () => {
  it("parses record counts used by the summary", () => {
    const parsed = parseMiningOverview(mining());
    expect(parsed?.records).toEqual({
      poolAccepted: 4,
      providerAccepted: 3,
      onchain: 2,
      recordCandidates: 6,
      records: 2,
      acceptedLastHour: 1,
      recordsLastHour: 1,
    });
    expect(parsed?.progress.qualifiedIdentities).toBe(2);
  });

  it("leaves records absent when the pool does not report them", () => {
    expect(parseMiningOverview(mining({ records: undefined }))?.records).toBeNull();
  });
});
