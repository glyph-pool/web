import { formatAge, formatCount, formatTimestamp } from "@/lib/format";
import type { Inventory, PoolSummary } from "@/lib/types";

export type PoolHealthState =
  | "loading"
  | "healthy"
  | "degraded"
  | "stale"
  | "demo"
  | "unavailable";

export type PoolHealthTone = "live" | "warn" | "error" | "idle";

export type PoolAlert = {
  severity: "warn" | "error";
  message: string;
};

export type PoolHealth = {
  state: PoolHealthState;
  alerts: PoolAlert[];
  detail: string | null;
};

type PoolHealthOptions = {
  isError?: boolean;
  errorDetail?: string;
  inventory?: Inventory;
};

export function poolHealth(
  summary: PoolSummary | undefined,
  { isError = false, errorDetail, inventory }: PoolHealthOptions = {},
): PoolHealth {
  if (isError) {
    return {
      state: "unavailable",
      alerts: [],
      detail: errorDetail ?? "The app API did not return the gateway summary.",
    };
  }

  if (!summary) {
    return { state: "loading", alerts: [], detail: null };
  }

  if (summary.mode === "stale") {
    const age = summary.age_secs === null ? null : formatAge(summary.age_secs);
    return {
      state: "stale",
      alerts: [
        {
          severity: "warn",
          message: `Gateway counters are stale; last success ${formatTimestamp(summary.last_success_at)}${
            age ? ` (${age} ago)` : ""
          }.`,
        },
      ],
      detail: null,
    };
  }

  if (summary.mode === "demo") {
    return {
      state: "demo",
      alerts: [
        {
          severity: "error",
          message:
            summary.counters_source === "in_memory_demo"
              ? "Gateway is serving in-memory demo counters, not live pool data."
              : "No indexed pool snapshot is available; gateway counters are not live.",
        },
      ],
      detail: null,
    };
  }

  const alerts: PoolAlert[] = [];
  const seats = summary.seats;

  if (summary.workers_online === 0) {
    alerts.push({ severity: "error", message: "No miner workers are online." });
  }
  if (summary.workers_online > 0 && summary.leases_active === 0) {
    alerts.push({
      severity: "warn",
      message: "Workers are online but no lease is active; mining is not advancing.",
    });
  }
  if (
    summary.workers_online > 0 &&
    summary.leases_active > 0 &&
    summary.candidates_verified === 0
  ) {
    alerts.push({
      severity: "warn",
      message: "No verified candidates this epoch while leases are active.",
    });
  }
  if (seats.known && seats.active !== null && seats.active < seats.target) {
    alerts.push({
      severity: "warn",
      message: `Qualified seats ${formatCount(seats.active)} of ${formatCount(
        seats.target,
      )}; below the seat target.`,
    });
  }
  if (inventory && inventory.last_errors.length > 0) {
    alerts.push({
      severity: "warn",
      message: `Indexer feed errors: ${inventory.last_errors.join(", ")}.`,
    });
  }

  return {
    state: alerts.length === 0 ? "healthy" : "degraded",
    alerts,
    detail: null,
  };
}

export function poolHealthTone(health: PoolHealth): PoolHealthTone {
  if (health.state === "healthy") return "live";
  if (health.state === "unavailable" || health.state === "demo") return "error";
  if (health.state === "degraded") {
    return health.alerts.some((alert) => alert.severity === "error") ? "error" : "warn";
  }
  if (health.state === "stale") return "warn";
  return "idle";
}
