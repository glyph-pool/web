import { describe, expect, it } from "vitest";

import {
  parseIssuedRig,
  parseOverview,
  parseRigList,
  parseSingleRig,
} from "./parsers";

const token = `gpr_${"a".repeat(43)}`;
const timestamp = "2026-12-08T10:00:00.000Z";

function rig(overrides: Record<string, unknown> = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "basement-01",
    tokenPrefix: "gpr_abc",
    createdAt: timestamp,
    lastSeenAt: null,
    revokedAt: null,
    rotatedAt: null,
    ...overrides,
  };
}

describe("miner parsers", () => {
  it("parses a rig list and keeps absent optional timestamps null", () => {
    const parsed = parseRigList({ rigs: [rig(), rig({ id: "b", lastSeenAt: timestamp })] });
    expect(parsed).toHaveLength(2);
    expect(parsed?.[0]?.lastSeenAt).toBeNull();
    expect(parsed?.[1]?.lastSeenAt).toBe(timestamp);
    expect(parseRigList({ rigs: [rig({ name: "" })] })).toBeNull();
    expect(parseRigList({ items: [] })).toBeNull();
  });

  it("parses a hashrate snapshot and rejects malformed telemetry", () => {
    const parsed = parseRigList({
      rigs: [
        rig({
          telemetry: {
            epoch: 229,
            sampledAt: timestamp,
            windowMs: 5000,
            hashesPerSecond: "1234.5",
            devices: [
              { id: "cpu:0", hashesPerSecond: "617.2" },
              { id: "cpu:1", hashesPerSecond: "617.3" },
              { id: "gpu:0", hashesPerSecond: "0" },
              { id: "", hashesPerSecond: "1" },
            ],
          },
        }),
        rig({ id: "b", telemetry: { epoch: 1, sampledAt: "bad", hashesPerSecond: "1" } }),
      ],
    });
    expect(parsed?.[0]?.telemetry?.hashesPerSecond).toBe("1234.5");
    expect(parsed?.[0]?.telemetry?.devices).toHaveLength(3);
    expect(parsed?.[1]?.telemetry).toBeNull();
  });

  it("parses telemetry details and leaves absent details null", () => {
    const details = {
      algorithm: "bpp9000/1.0.0",
      endpoint: "wss://api.pool.glyphq.org/gpp/v1",
      uptimeSeconds: 3600,
      attempts: 123456,
      candidates: 12,
      bestScore: "4100",
      shares: { inflight: 1, queued: 2, stale: 0, duplicates: 0, providerPending: 1 },
      jobDeadline: 1765389600000,
      phase: "mining",
      poolThreshold: "4350",
      networkThreshold: "3504",
      rttMs: 42.5,
    };
    const parsed = parseRigList({
      rigs: [
        rig({
          telemetry: {
            epoch: 1,
            sampledAt: timestamp,
            windowMs: 5000,
            hashesPerSecond: "1",
            details,
          },
        }),
        rig({
          id: "b",
          telemetry: {
            epoch: 1,
            sampledAt: timestamp,
            windowMs: 5000,
            hashesPerSecond: "1",
          },
        }),
      ],
    });
    expect(parsed?.[0]?.telemetry?.details).toMatchObject(details);
    expect(parsed?.[1]?.telemetry?.details).toBeNull();
  });

  it("rejects a call with an invalid contact timestamp without dropping the rig", () => {
    const parsed = parseRigList({ rigs: [rig({ lastSeenAt: "not-a-date" })] });
    expect(parsed?.[0]?.lastSeenAt).toBeNull();
  });

  it("accepts a one-time issued rig and rejects a malformed token", () => {
    expect(parseIssuedRig({ rig: rig(), token })?.token).toBe(token);
    expect(parseIssuedRig({ rig: rig(), token: "gpr_short" })).toBeNull();
    expect(parseIssuedRig({ rig: rig() })).toBeNull();
  });

  it("parses a single-rig mutation response", () => {
    expect(parseSingleRig({ rig: rig({ name: "renamed" }) })?.name).toBe("renamed");
    expect(parseSingleRig({ rig: rig({ id: "" }) })).toBeNull();
  });

  it("parses an overview and preserves unreported fields", () => {
    const parsed = parseOverview({
      user: {
        id: "user-1",
        username: "ada",
        displayUsername: "Ada",
        role: "admin",
        createdAt: timestamp,
      },
      miner: { displayName: "basement", createdAt: timestamp },
      miners: 2,
      session: { expiresAt: timestamp },
      pool: { status: "ok", version: "1.0.0", environment: "production" },
    });
    expect(parsed?.user.username).toBe("ada");
    expect(parsed?.pool.status).toBe("ok");
    expect(parsed?.miners).toBe(2);

    const sparse = parseOverview({ user: { username: "ada" }, session: {}, pool: {} });
    expect(sparse?.user.role).toBeNull();
    expect(sparse?.user.displayUsername).toBeNull();
    expect(sparse?.pool.version).toBeNull();
    expect(sparse?.miners).toBeNull();
    expect(parseOverview({ user: {} })).toBeNull();
  });

  it("does not invent a miner count from a malformed value", () => {
    const parsed = parseOverview({
      user: { username: "ada" },
      session: {},
      pool: {},
      miners: 1.5,
    });
    expect(parsed?.miners).toBeNull();
    expect(parseOverview({ user: { username: "ada" }, session: {}, pool: {}, miners: -1 })?.miners).toBeNull();
  });
});
