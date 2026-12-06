import { poolHealth, poolHealthTone, type PoolHealth, type PoolHealthState, type PoolHealthTone } from "@/lib/pool-health";
import type { PoolSummary } from "@/lib/types";

const STATE_LABEL: Record<Exclude<PoolHealthState, "loading">, string> = {
  healthy: "Pool live",
  degraded: "Pool degraded",
  stale: "Pool stale",
  demo: "Pool not live",
  unavailable: "Pool unavailable",
};

const TONE_CLASS: Record<PoolHealthTone, string> = {
  live: "status-live",
  warn: "status-stale",
  error: "status-error",
  idle: "status-idle",
};

function statusText(health: PoolHealth): string {
  if (health.state === "loading") return "Reading pool status";
  if (health.state === "healthy") return `${STATE_LABEL.healthy} · no active alerts`;

  const label = STATE_LABEL[health.state];
  const first = health.alerts[0]?.message;
  if (!first) return label;

  const remaining = health.alerts.length > 1 ? ` (+${health.alerts.length - 1} more)` : "";
  return `${label} · ${first}${remaining}`;
}

export function PoolStatusLine({
  summary,
  isError = false,
  className = "",
}: {
  summary?: PoolSummary;
  isError?: boolean;
  className?: string;
}) {
  const health = poolHealth(summary, { isError });
  const assertive = health.state === "unavailable";

  return (
    <p
      role={assertive ? "alert" : "status"}
      aria-live={assertive ? "assertive" : "polite"}
      aria-atomic="true"
      className={`flex items-start gap-2 font-mono text-[10.5px] leading-relaxed text-muted ${className}`}
    >
      <span aria-hidden="true" className={`status-dot mt-[0.4em] ${TONE_CLASS[poolHealthTone(health)]}`} />
      <span>
        <span className="sr-only">Pool status: </span>
        {statusText(health)}
      </span>
    </p>
  );
}
