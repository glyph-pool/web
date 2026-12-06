"use client";

import { Button } from "@/components/ui/button";
import { poolHealthTone, type PoolHealth, type PoolHealthState, type PoolHealthTone } from "@/lib/pool-health";

const STATE_LABEL: Record<PoolHealthState, string> = {
  loading: "Checking",
  healthy: "All clear",
  degraded: "Degraded",
  stale: "Stale",
  demo: "Demo",
  unavailable: "Unavailable",
};

const TONE_CLASS: Record<PoolHealthTone, { dot: string; border: string; text: string }> = {
  live: { dot: "status-live", border: "border-ok", text: "text-ok" },
  warn: { dot: "status-stale", border: "border-warn", text: "text-warn" },
  error: { dot: "status-error", border: "border-error", text: "text-error" },
  idle: { dot: "status-idle", border: "border-line", text: "text-muted" },
};

export function PoolAlerts({
  health,
  onRetry,
  retrying,
}: {
  health: PoolHealth;
  onRetry: () => void;
  retrying: boolean;
}) {
  const tone = TONE_CLASS[poolHealthTone(health)];
  const unavailable = health.state === "unavailable";

  return (
    <div className={`mt-5 border-l pl-3 ${tone.border}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="pool-alerts-title" className="mono-label">
          Operator alerts
        </h3>
        <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-muted">
          <span aria-hidden="true" className={`status-dot ${tone.dot}`} />
          {STATE_LABEL[health.state]}
        </span>
      </div>

      <div
        role={unavailable ? "alert" : "status"}
        aria-live={unavailable ? "assertive" : "polite"}
        aria-atomic="true"
        aria-labelledby="pool-alerts-title"
        className="mt-2 min-h-[2.6em]"
      >
        {health.state === "loading" ? (
          <p className="font-mono text-[10.5px] text-muted">Reading pool summary…</p>
        ) : health.state === "healthy" ? (
          <p className={`font-mono text-[10.5px] ${tone.text}`}>
            No active operator alerts. Counters are live.
          </p>
        ) : unavailable ? (
          <>
            <p className="text-[12px] text-error">Pool summary unavailable.</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{health.detail}</p>
          </>
        ) : (
          <ul className="grid gap-1">
            {health.alerts.map((alert) => (
              <li
                key={alert.message}
                className={`font-mono text-[10.5px] leading-relaxed ${
                  alert.severity === "error" ? "text-error" : "text-warn"
                }`}
              >
                <span className="sr-only">{alert.severity === "error" ? "Error: " : "Warning: "}</span>
                {alert.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {unavailable ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="mt-2 px-0"
          onClick={onRetry}
          disabled={retrying}
        >
          {retrying ? "Retrying…" : "Retry"}
        </Button>
      ) : null}
    </div>
  );
}
