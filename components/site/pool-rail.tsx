"use client";

import Link from "next/link";
import { usePoolSummary } from "@/lib/queries";
import type { PoolSummary } from "@/lib/types";
import { formatAge, formatClock, formatCount, formatTick, formatTimestamp } from "@/lib/format";
import { ModeBadge, type Mode } from "./mode-badge";
import { PoolFigure } from "./pool-figure";
import { PoolStatusLine } from "./pool-status-line";

function modeOf(summary: PoolSummary | undefined, isError: boolean): Mode {
  if (isError) return "unavailable";
  if (!summary) return "loading";
  return summary.mode;
}

export function PoolRail() {
  const query = usePoolSummary();
  const summary = query.data;
  const mode = modeOf(summary, query.isError);
  const seats = summary?.seats;
  const seatsKnown = Boolean(seats?.known && seats.active !== null);
  const seatPercent =
    seatsKnown && seats && seats.active !== null
      ? Math.min(100, Math.round((seats.active / seats.target) * 100))
      : 0;

  return (
    <aside className="desktop-rail" aria-label="Live pool instrument">
      <div className="rail-sticky" data-rail>
        <div className="flex items-center justify-between border-b border-line pb-3">
          <span className="mono-label">Pool state</span>
          <ModeBadge mode={mode} />
        </div>

        <div className="mt-3">
          <PoolStatusLine summary={summary} isError={query.isError} />
        </div>

        <div className="relative mt-4 overflow-hidden">
          <div
            data-rail-progress
            aria-hidden="true"
            className="absolute left-0 top-0 h-px w-full origin-left scale-x-0 bg-ink"
          />
          <PoolFigure />
        </div>
        <p className="mt-1 font-mono text-[10.5px] text-muted">A pool hub with miners connected.</p>

        <div className="mt-6 border-t border-line pt-4">
          <div className="flex items-end justify-between gap-3">
            <span className="mono-label">Epoch</span>
            <span className="font-mono text-[26px] leading-none tracking-[-0.04em] tabular">
              {formatCount(summary?.epoch)}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <span className="mono-label">Tick</span>
            <span className="font-mono text-[12px] tabular">{formatTick(summary?.tick)}</span>
          </div>
        </div>

        <dl className="mt-4 grid gap-0 border-t border-line">
          <Row label="Seats" value={seatsKnown && seats ? `${formatCount(seats.active)} / ${formatCount(seats.target)}` : `unknown / ${formatCount(seats?.target)}`} />
          {seatsKnown && (
            <div className="pb-3">
              <div className="mt-2 h-px w-full bg-line-soft" aria-hidden="true">
                <div className="h-px bg-ink" style={{ width: `${seatPercent}%` }} />
              </div>
            </div>
          )}
          <Row label="Workers" value={formatCount(summary?.workers_online)} />
          <Row label="Active leases" value={formatCount(summary?.leases_active)} />
          <Row label="Verified candidates" value={formatCount(summary?.candidates_verified)} />
        </dl>

        <div className="mt-2 border-t border-line pt-3">
          <p className="font-mono text-[10.5px] leading-relaxed text-muted">
            {mode === "stale" && summary
              ? `Stale · age ${formatAge(summary.age_secs)} · last success ${formatTimestamp(summary.last_success_at)}`
              : mode === "live" && summary
                ? `Updated ${formatClock(query.dataUpdatedAt)} · ${summary.counters_source}`
                : mode === "demo" && summary
                  ? "Gateway reports demo counters. These values are not live pool numbers."
                  : mode === "unavailable"
                    ? "Live summary unavailable. The console shows the upstream error."
                    : "Reading /api/v1/pool/summary"}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-3">
          <Link href="/dashboard" className="text-link text-[12px]">
            Open console
          </Link>
          <a
            href="/api/v1/pool/summary"
            className="font-mono text-[10.5px] text-muted underline decoration-line underline-offset-4 hover:decoration-foreground"
          >
            summary.json
          </a>
        </div>
      </div>
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2 last:border-b-0">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="font-mono text-[12px] tabular">{value}</dd>
    </div>
  );
}
