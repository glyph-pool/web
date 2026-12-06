"use client";

import { usePoolSummary } from "@/lib/queries";
import { formatCount, formatTick } from "@/lib/format";
import { ModeBadge, type Mode } from "./mode-badge";
import { PoolStatusLine } from "./pool-status-line";

export function MobilePoolStrip() {
  const query = usePoolSummary();
  const summary = query.data;
  const mode: Mode = query.isError ? "unavailable" : summary?.mode ?? "loading";
  const seats = summary?.seats;
  const seatsKnown = Boolean(seats?.known && seats.active !== null);

  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between border-y border-line py-2.5">
        <ModeBadge mode={mode} />
        <span className="font-mono text-[11px] text-muted">
          {summary ? `epoch ${formatCount(summary.epoch)} / tick ${formatTick(summary.tick)}` : "reading summary"}
        </span>
      </div>
      <PoolStatusLine
        summary={summary}
        isError={query.isError}
        className="border-b border-line py-2"
      />
      <dl className="grid grid-cols-3 border-b border-line">
        <div className="border-r border-line-soft py-3 pr-3">
          <dt className="mono-label">Seats</dt>
          <dd className="mt-1 font-mono text-[15px] tabular">
            {seatsKnown && seats ? formatCount(seats.active) : "—"}
            <span className="text-[11px] text-muted"> / {formatCount(seats?.target)}</span>
          </dd>
        </div>
        <div className="border-r border-line-soft px-3 py-3">
          <dt className="mono-label">Workers</dt>
          <dd className="mt-1 font-mono text-[15px] tabular">{formatCount(summary?.workers_online)}</dd>
        </div>
        <div className="py-3 pl-3">
          <dt className="mono-label">Leases</dt>
          <dd className="mt-1 font-mono text-[15px] tabular">{formatCount(summary?.leases_active)}</dd>
        </div>
      </dl>
    </div>
  );
}
