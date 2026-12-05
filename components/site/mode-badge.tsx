import { cn } from "cn";

const labels = {
  live: "Live",
  stale: "Stale",
  demo: "Demo",
  loading: "Connecting",
  unavailable: "Unavailable",
} as const;

export type Mode = keyof typeof labels;

export function ModeBadge({ mode, className }: { mode: Mode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-[11px]", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "status-dot",
          mode === "live" && "status-live",
          mode === "stale" && "status-stale",
          mode === "demo" && "status-demo",
          (mode === "loading" || mode === "unavailable") && "status-idle",
        )}
      />
      <span className="text-muted">{labels[mode]}</span>
    </span>
  );
}
