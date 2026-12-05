import { useCallback, useEffect, useState } from "react";

export const SEATS_TARGET = 225;
const SUMMARY_ENDPOINT = "/api/v1/pool/summary";
const REQUEST_TIMEOUT_MS = 7000;

export type PoolMode = "live" | "stale" | "demo";

export type PoolSeats = {
  known: boolean;
  active: number | null;
  target: number;
};

export type PoolSummary = {
  mode: PoolMode;
  stale: boolean;
  epoch: number | null;
  workers: number | null;
  leases: number | null;
  verifiedCandidates: number | null;
  seats: PoolSeats;
  lastSuccessAt: string | null;
  ageSecs: number | null;
};

export type PoolState =
  | { status: "loading"; summary: null; fetchedAt: null; reason: null }
  | { status: "live"; summary: PoolSummary; fetchedAt: number; reason: null }
  | { status: "stale"; summary: PoolSummary; fetchedAt: number; reason: null }
  | { status: "demo"; summary: PoolSummary; fetchedAt: number; reason: string };

/** Clearly-labelled demo values, only used when the live endpoint cannot answer. */
const DEMO_SUMMARY: PoolSummary = {
  mode: "demo",
  stale: false,
  epoch: 128,
  workers: 42,
  leases: 61,
  verifiedCandidates: 1284,
  seats: { known: true, active: 42, target: SEATS_TARGET },
  lastSuccessAt: null,
  ageSecs: null,
};

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberFrom(source: JsonObject, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      return value;
    }
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed >= 0) {
        return parsed;
      }
    }
  }
  return null;
}

function timestampFrom(source: JsonObject): string | null {
  const value = source.last_success_at ?? source.lastSuccessAt ?? source.lastSuccess;
  if (typeof value === "string" && value.trim() !== "") {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    const millis = value > 1e12 ? value : value * 1000;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

function seatsTargetFrom(source: JsonObject): number {
  const seats = source.seats;
  const target = isObject(seats)
    ? numberFrom(seats, ["target", "capacity", "max"])
    : numberFrom(source, ["seatsTarget", "seats_target", "seatTarget", "seat_target"]);
  return target !== null && target > 0 ? target : SEATS_TARGET;
}

function seatsFrom(source: JsonObject): PoolSeats {
  const seats = source.seats;
  const target = seatsTargetFrom(source);

  if (!isObject(seats)) {
    return { known: false, active: null, target };
  }

  return {
    known: seats.known === true,
    active: numberFrom(seats, ["active"]),
    target,
  };
}

function modeFrom(source: JsonObject, stale: boolean): PoolMode {
  if (stale) return "stale";

  const mode = typeof source.mode === "string" ? source.mode.toLowerCase() : "";
  if (mode === "demo") return "demo";
  if (mode === "stale") return "stale";
  return "live";
}

function normaliseSummary(payload: unknown): PoolSummary {
  if (!isObject(payload)) {
    throw new Error("pool summary was not a JSON object");
  }

  const source = isObject(payload.data) ? payload.data : isObject(payload.pool) ? payload.pool : payload;
  const stale = source.stale === true || source.stale === "true";

  const summary: PoolSummary = {
    mode: modeFrom(source, stale),
    stale,
    epoch: numberFrom(source, ["epoch", "currentEpoch", "current_epoch", "epochNumber", "epoch_number"]),
    workers: numberFrom(source, [
      "workers_online",
      "workersOnline",
      "workers",
      "workerCount",
      "worker_count",
      "activeWorkers",
      "active_workers",
    ]),
    leases: numberFrom(source, [
      "leases_active",
      "leasesActive",
      "leases",
      "leaseCount",
      "lease_count",
      "activeLeases",
      "active_leases",
    ]),
    verifiedCandidates: numberFrom(source, [
      "candidates_verified",
      "candidatesVerified",
      "verifiedCandidates",
      "verified_candidates",
      "verifiedCandidateCount",
      "verified_candidate_count",
      "verified",
    ]),
    seats: seatsFrom(source),
    lastSuccessAt: timestampFrom(source),
    ageSecs: numberFrom(source, ["age_secs", "ageSecs", "age"]),
  };

  const recognised =
    summary.mode !== "live" ||
    summary.stale ||
    summary.epoch !== null ||
    summary.workers !== null ||
    summary.leases !== null ||
    summary.verifiedCandidates !== null ||
    isObject(source.seats) ||
    "seats" in source ||
    summary.lastSuccessAt !== null ||
    summary.ageSecs !== null ||
    typeof source.mode === "string";

  if (!recognised) {
    throw new Error("pool summary had no recognisable pool fields");
  }

  return summary;
}

async function fetchSummary(signal: AbortSignal): Promise<PoolSummary> {
  const response = await fetch(SUMMARY_ENDPOINT, {
    headers: { accept: "application/json" },
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`pool summary returned HTTP ${response.status}`);
  }

  return normaliseSummary((await response.json()) as unknown);
}

export function usePoolSummary() {
  const [state, setState] = useState<PoolState>({
    status: "loading",
    summary: null,
    fetchedAt: null,
    reason: null,
  });
  const [pending, setPending] = useState(true);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    let timedOut = false;

    setPending(true);

    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    fetchSummary(controller.signal)
      .then((summary) => {
        if (cancelled) return;
        const fetchedAt = Date.now();

        if (summary.mode === "demo") {
          setState({
            status: "demo",
            summary,
            fetchedAt,
            reason: "gateway reports demo mode",
          });
          return;
        }

        setState({
          status: summary.mode === "live" ? "live" : "stale",
          summary,
          fetchedAt,
          reason: null,
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const reason = timedOut
          ? "request timed out"
          : error instanceof Error
            ? error.message
            : "unknown error";
        setState({ status: "demo", summary: DEMO_SUMMARY, fetchedAt: Date.now(), reason });
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (!cancelled) setPending(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  return { state, pending, refresh };
}
