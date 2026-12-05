"use client";

import { usePoolSummary } from "@/lib/queries";
import { formatAge, formatClock, formatCount, formatTick, formatTimestamp } from "@/lib/format";
import { ModeBadge, type Mode } from "@/components/site/mode-badge";

export function EpochReadout() {
  const query = usePoolSummary();
  const summary = query.data;
  const mode: Mode = query.isError ? "unavailable" : summary?.mode ?? "loading";
  const seats = summary?.seats;
  const seatsKnown = Boolean(seats?.known && seats.active !== null);

  return (
    <div className="border-t border-line pt-4">
      <div className="flex items-center justify-between gap-4">
        <span className="mono-label">Current epoch</span>
        <ModeBadge mode={mode} />
      </div>

      <div className="mt-3 flex items-end justify-between gap-4 border-b border-line pb-4">
        <span className="font-mono text-[clamp(48px,7vw,76px)] leading-none tracking-[-0.07em] tabular">
          {formatCount(summary?.epoch)}
        </span>
        <span className="pb-1 font-mono text-[11px] leading-relaxed text-muted">
          tick {formatTick(summary?.tick)}
          <br />
          {summary ? `${summary.counters_source}` : "no snapshot"}
        </span>
      </div>

      <dl className="grid gap-0">
        <ReadoutRow
          label="Qualified seats"
          value={seatsKnown && seats ? `${formatCount(seats.active)} / ${formatCount(seats.target)}` : `unknown / ${formatCount(seats?.target)}`}
        />
        <ReadoutRow label="Workers online" value={formatCount(summary?.workers_online)} />
        <ReadoutRow label="Active leases" value={formatCount(summary?.leases_active)} />
        <ReadoutRow label="Verified candidates" value={formatCount(summary?.candidates_verified)} />
      </dl>

      <p className="mt-3 font-mono text-[10.5px] leading-relaxed text-muted">
        {mode === "stale" && summary
          ? `Stale · age ${formatAge(summary.age_secs)} · last success ${formatTimestamp(summary.last_success_at)}`
          : mode === "live" && summary
            ? `Updated ${formatClock(query.dataUpdatedAt)} · /api/v1/pool/summary`
            : mode === "demo" && summary
              ? "Demo counters from the gateway. Not live pool numbers."
              : mode === "unavailable"
                ? "Summary unavailable. The console shows the upstream detail."
                : "Reading /api/v1/pool/summary"}
      </p>
    </div>
  );
}

function ReadoutRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2 last:border-b-0">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="font-mono text-[12px] tabular">{value}</dd>
    </div>
  );
}
