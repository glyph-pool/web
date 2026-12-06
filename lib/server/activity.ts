import type { ActivitySourceState, PoolActivity, RejectedReason } from "@/lib/types";
import { GATEWAY_BASE } from "@/lib/server/upstream";

const VERIFIER_BASE = process.env.GLYPH_VERIFIER_URL ?? "http://verifier:8080";

const WINDOW_MS = 60 * 60_000;
const MIN_WINDOW_MS = 30_000;
const SAMPLE_INTERVAL_MS = 1_000;
const MAX_SAMPLES = 512;
const FETCH_TIMEOUT_MS = 3_000;

const ACCEPTED_COUNTER = "glyph_pool_candidates_accepted";
const REJECTED_COUNTER = "glyph_pool_candidates_rejected";
const REASON_PREFIX = "glyph_pool_verifier_reason_";
const REASON_SUFFIX = "_total";
const OK_REASON = "ok";

type Snapshot = {
  at: number;
  uptime: number;
  counters: Map<string, number>;
};

type Measured = {
  perHour: number;
  count: number;
  windowSecs: number;
};

/**
 * In-process sample histories. The counters are cumulative and carry no
 * timestamps, so a rate needs at least two observations. Histories stay within
 * one hour and are reset when a service restarts (uptime or a counter falls).
 */
const gatewayHistory: Snapshot[] = [];
const verifierHistory: Snapshot[] = [];

async function scrape(base: string): Promise<Snapshot | null> {
  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/metrics`, {
      cache: "no-store",
      headers: { accept: "text/plain" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;

    const counters = new Map<string, number>();
    let uptime: number | null = null;
    for (const rawLine of (await response.text()).split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const parts = line.split(/\s+/);
      const name = parts[0];
      const value = Number(parts[1]);
      if (!name || !Number.isFinite(value)) continue;
      // Labelled samples are not used by the activity rates.
      if (name.includes("{")) continue;
      if (name === "glyph_pool_uptime_seconds") {
        uptime = value;
      } else {
        counters.set(name, value);
      }
    }

    if (uptime === null) return null;
    return { at: Date.now(), uptime, counters };
  } catch {
    return null;
  }
}

function regressed(previous: Snapshot, next: Snapshot): boolean {
  for (const [name, value] of previous.counters) {
    const current = next.counters.get(name);
    if (current !== undefined && current < value) return true;
  }
  return false;
}

function observe(history: Snapshot[], snapshot: Snapshot) {
  const last = history[history.length - 1];
  if (last) {
    if (snapshot.uptime < last.uptime || regressed(last, snapshot)) {
      history.length = 0;
    } else if (snapshot.at - last.at < SAMPLE_INTERVAL_MS) {
      history[history.length - 1] = snapshot;
      return;
    }
  }

  history.push(snapshot);
  const cutoff = snapshot.at - WINDOW_MS;
  while (history.length > 1) {
    const oldest = history[0];
    if (!oldest || oldest.at >= cutoff) break;
    history.shift();
  }
  if (history.length > MAX_SAMPLES) history.splice(0, history.length - MAX_SAMPLES);
}

/** Rate for the sum of `names` over the widest observed window up to one hour. */
function rate(history: Snapshot[], names: string[]): Measured | null {
  if (history.length < 2 || names.length === 0) return null;
  const last = history[history.length - 1];
  if (!last) return null;

  let first: Snapshot | undefined;
  for (const sample of history) {
    if (last.at - sample.at <= WINDOW_MS) {
      first = sample;
      break;
    }
  }
  if (!first) return null;

  const windowMs = last.at - first.at;
  if (windowMs < MIN_WINDOW_MS) return null;

  let count = 0;
  for (const name of names) {
    const before = first.counters.get(name);
    const after = last.counters.get(name);
    if (before === undefined || after === undefined || after < before) return null;
    count += after - before;
  }

  return {
    perHour: (count / windowMs) * 3_600_000,
    count,
    windowSecs: windowMs / 1000,
  };
}

function reasonMetricNames(history: Snapshot[]): string[] {
  const last = history[history.length - 1];
  if (!last) return [];
  const names: string[] = [];
  for (const name of last.counters.keys()) {
    if (!name.startsWith(REASON_PREFIX) || !name.endsWith(REASON_SUFFIX)) continue;
    // The verifier also exports `<reason>_micros_total`; those are durations.
    if (name.endsWith("_micros_total")) continue;
    const reason = name.slice(REASON_PREFIX.length, -REASON_SUFFIX.length);
    if (reason && reason !== OK_REASON) names.push(name);
  }
  return names;
}

function rejectedReasons(history: Snapshot[]): RejectedReason[] {
  const rows: RejectedReason[] = [];
  for (const name of reasonMetricNames(history)) {
    const reason = name.slice(REASON_PREFIX.length, -REASON_SUFFIX.length);
    const measured = rate(history, [name]);
    if (measured && measured.count > 0) {
      rows.push({ reason, count: measured.count, per_hour: measured.perHour });
    }
  }
  return rows.sort(
    (left, right) => right.per_hour - left.per_hour || left.reason.localeCompare(right.reason),
  );
}

function sourceState(available: boolean, measured: Measured | null): ActivitySourceState {
  if (!available) return "unavailable";
  return measured ? "ready" : "collecting";
}

/**
 * Read the gateway and verifier Prometheus counters and derive hourly rates
 * from samples observed by this server process. No rate is returned until a
 * 30 second window exists; an unreachable service yields `null`, never zero.
 */
export async function collectPoolActivity(): Promise<PoolActivity> {
  const [gatewaySnapshot, verifierSnapshot] = await Promise.all([
    scrape(GATEWAY_BASE),
    scrape(VERIFIER_BASE),
  ]);

  if (gatewaySnapshot) observe(gatewayHistory, gatewaySnapshot);
  if (verifierSnapshot) observe(verifierHistory, verifierSnapshot);

  const gatewayAvailable = gatewaySnapshot !== null;
  const verifierAvailable = verifierSnapshot !== null;
  const gatewayCounters =
    gatewaySnapshot !== null &&
    gatewaySnapshot.counters.has(ACCEPTED_COUNTER) &&
    gatewaySnapshot.counters.has(REJECTED_COUNTER);

  const submissions =
    gatewayAvailable && gatewayCounters
      ? rate(gatewayHistory, [ACCEPTED_COUNTER, REJECTED_COUNTER])
      : null;
  const accepted =
    gatewayAvailable && gatewayCounters ? rate(gatewayHistory, [ACCEPTED_COUNTER]) : null;
  const verifierReasons = reasonMetricNames(verifierHistory);
  const rejected =
    verifierAvailable && verifierReasons.length > 0
      ? rate(verifierHistory, verifierReasons)
      : null;

  const details: string[] = [];
  if (!gatewayAvailable) {
    details.push("Gateway counters unreachable; submission rates unavailable.");
  } else if (!gatewayCounters) {
    details.push("Gateway does not expose candidate counters.");
  } else if (!submissions) {
    details.push("Collecting a submission rate window (30s minimum).");
  }
  if (!verifierAvailable) {
    details.push("Verifier reason counters unavailable.");
  } else if (verifierReasons.length === 0) {
    details.push("Verifier does not expose reason counters.");
  } else if (!rejected) {
    details.push("Collecting a rejection rate window (30s minimum).");
  }

  const sampledAt = Math.max(gatewaySnapshot?.at ?? 0, verifierSnapshot?.at ?? 0);

  return {
    generated_at: new Date(sampledAt || Date.now()).toISOString(),
    window_secs: submissions?.windowSecs ?? accepted?.windowSecs ?? rejected?.windowSecs ?? null,
    submissions_per_hour: submissions?.perHour ?? null,
    accepted_per_hour: accepted?.perHour ?? null,
    rejected_total_per_hour: rejected?.perHour ?? null,
    rejected_window_secs: rejected?.windowSecs ?? null,
    rejected: verifierAvailable ? rejectedReasons(verifierHistory) : [],
    sources: {
      gateway:
        gatewayAvailable && gatewayCounters
          ? sourceState(true, submissions)
          : "unavailable",
      verifier:
        verifierAvailable && verifierReasons.length > 0
          ? sourceState(true, rejected)
          : "unavailable",
    },
    detail: details.length > 0 ? details.join(" ") : null,
  };
}
