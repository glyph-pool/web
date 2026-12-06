"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Mode } from "@/components/site/mode-badge";
import { formatAge, formatClock, formatCount, formatRate, formatReason } from "@/lib/format";
import type { PoolActivity } from "@/lib/types";

type PoolActivityPanelProps = {
  activity: PoolActivity | undefined;
  isPending: boolean;
  isError: boolean;
  errorDetail: string | null;
  workersOnline: number | undefined;
  leasesActive: number | undefined;
  poolMode: Mode;
  onRetry: () => void;
  retrying: boolean;
};

export function PoolActivityPanel({
  activity,
  isPending,
  isError,
  errorDetail,
  workersOnline,
  leasesActive,
  poolMode,
  onRetry,
  retrying,
}: PoolActivityPanelProps) {
  const demo = poolMode === "demo";
  const poolStale = poolMode === "stale";
  const poolUnavailable = poolMode === "unavailable";
  const live = isError ? undefined : activity;
  const verifierState = live?.sources.verifier;
  const rejected = live?.rejected ?? [];
  const rejectedCount = rejected.reduce((total, row) => total + row.count, 0);

  return (
    <section aria-labelledby="pool-activity-title" className="section-rule mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pool-activity-title" className="text-[15px] font-medium">
          Pool activity
        </h2>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10.5px] text-muted">gateway + verifier</span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onRetry}
            disabled={retrying}
          >
            <RefreshCw aria-hidden="true" />
            {retrying ? "syncing" : "refresh"}
          </Button>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
        <ActivityStat label="Submissions / hour" value={formatRate(live?.submissions_per_hour)} />
        <ActivityStat label="Accepted / hour" value={formatRate(live?.accepted_per_hour)} />
        <ActivityStat
          label="Active leases"
          value={poolUnavailable ? "—" : formatCount(leasesActive)}
        />
        <ActivityStat
          label="Workers online"
          value={poolUnavailable ? "—" : formatCount(workersOnline)}
        />
      </dl>

      {poolUnavailable ? (
        <p className="mt-3 border-l border-warn pl-3 font-mono text-[10.5px] leading-relaxed text-warn">
          Pool summary unavailable; lease and worker counts are withheld.
        </p>
      ) : null}
      {poolStale ? (
        <p className="mt-3 border-l border-warn pl-3 font-mono text-[10.5px] leading-relaxed text-warn">
          Pool summary is stale; lease and worker counts may not reflect current mining.
        </p>
      ) : null}
      {demo ? (
        <p className="mt-3 border-l border-warn pl-3 font-mono text-[10.5px] leading-relaxed text-warn">
          Gateway is serving demo counters. Activity rates below are not live pool numbers.
        </p>
      ) : null}

      {isError ? (
        <div className="mt-4 border-l border-error pl-3">
          <p className="text-[12.5px] text-error">Activity counters unavailable.</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            {errorDetail ?? "The app API did not return the activity counters."}
          </p>
        </div>
      ) : (
        <div className="mt-3">
          <p className="max-w-[74ch] font-mono text-[10.5px] leading-relaxed text-muted">
            {isPending
              ? "Reading cumulative gateway and verifier counters…"
              : activity
                ? [
                    activity.window_secs
                      ? `Rate window ${formatAge(activity.window_secs)}`
                      : "",
                    activity.generated_at
                      ? `sampled ${formatClock(Date.parse(activity.generated_at))}`
                      : "",
                    activity.detail ?? "gateway accepted/rejected and verifier reason counters",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : "Activity counters unavailable."}
          </p>
        </div>
      )}

      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="mono-label">Rejected by reason</h3>
          <span className="font-mono text-[10.5px] text-muted">
            {verifierState === "ready" && live?.rejected_window_secs
              ? `verifier · ${formatCount(rejectedCount)} in ${formatAge(live.rejected_window_secs)}`
              : verifierState === "unavailable"
                ? "verifier unavailable"
                : verifierState === "collecting"
                  ? "collecting"
                  : "—"}
          </span>
        </div>

        {isError ? null : verifierState === "unavailable" ? (
          <p className="mt-3 border-l border-warn pl-3 text-[12px] leading-relaxed text-warn">
            Verifier reason counters are unavailable; the rejection breakdown cannot be shown.
          </p>
        ) : verifierState === "collecting" || isPending ? (
          <p className="mt-3 font-mono text-[11px] text-muted">
            Collecting a rejection window from verifier counters…
          </p>
        ) : verifierState !== "ready" ? (
          <p className="mt-3 border-l border-warn pl-3 text-[12px] leading-relaxed text-warn">
            Verifier reason counters are unavailable; the rejection breakdown cannot be shown.
          </p>
        ) : rejected.length === 0 ? (
          <p className="mt-3 font-mono text-[11px] text-muted">
            No rejected verdicts in the observed window.
          </p>
        ) : (
          <table className="mt-2 w-full border-collapse text-left">
            <caption className="sr-only">
              Rejected verifier verdicts by reason in the observed window
            </caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="mono-label py-1.5 pr-3 font-normal">
                  Reason
                </th>
                <th scope="col" className="mono-label py-1.5 pr-3 text-right font-normal">
                  Count
                </th>
                <th scope="col" className="mono-label py-1.5 text-right font-normal">
                  Per hour
                </th>
              </tr>
            </thead>
            <tbody>
              {rejected.map((row) => (
                <tr key={row.reason} className="border-b border-line-soft last:border-b-0">
                  <td className="break-words py-1.5 pr-3 font-mono text-[11px] leading-snug">
                    {formatReason(row.reason)}
                  </td>
                  <td className="py-1.5 pr-3 text-right font-mono text-[11px] tabular">
                    {formatCount(row.count)}
                  </td>
                  <td className="py-1.5 text-right font-mono text-[11px] tabular">
                    {formatRate(row.per_hour)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function ActivityStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper px-3 py-3">
      <dt className="mono-label">{label}</dt>
      <dd className="mt-1 font-mono text-[15px] tabular">{value}</dd>
    </div>
  );
}
