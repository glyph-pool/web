"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpRight, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/site/wordmark";
import { authClient } from "@/lib/auth-client";
import {
  formatAge,
  formatCount,
  formatRate,
  formatReason,
  formatTimestamp,
} from "@/lib/format";
import { OpsApiError, useOpsStatus } from "./use-ops-status";
import type {
  OpsAlert,
  OpsCoordinator,
  OpsSeverity,
  OpsStatus,
  OpsViewer,
} from "./types";

type OpsConsoleProps = {
  viewer: OpsViewer;
  host: string;
  initialData: OpsStatus;
};

function count(value: number | null | undefined): string {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "unknown"
    : formatCount(value);
}

function rate(value: number | null | undefined): string {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "unknown"
    : formatRate(value);
}

function age(value: number | null | undefined): string {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "unknown"
    : formatAge(value);
}

function millis(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "unknown";
  return `${value < 10 ? value.toFixed(2) : value.toFixed(1)} ms`;
}

function percent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "unknown";
  return `${(value * 100).toFixed(1)}%`;
}

function stamp(value: string | null | undefined): string {
  return value ? formatTimestamp(value) : "unknown";
}

function label(value: string | null | undefined): string {
  return value && value.length > 0 ? value : "unknown";
}

function yesNo(value: boolean | null | undefined): string {
  if (value === null || value === undefined) return "unknown";
  return value ? "yes" : "no";
}

/** Percentage points as reported by the gateway, not a 0..1 ratio. */
function pct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "unknown";
  return `${value.toFixed(2).replace(/\.?0+$/, "")}%`;
}

function ppmPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "unknown";
  return pct(value / 10_000);
}

/** QU amounts arrive as quoted integers; keep them exact and readable. */
function qu(value: string | null | undefined): string {
  if (!value) return "unknown";
  try {
    return `${BigInt(value).toLocaleString("en-US")} QU`;
  } catch {
    return value;
  }
}

function amount(value: string | null | undefined): bigint | null {
  if (!value) return null;
  try {
    return BigInt(value);
  } catch {
    return null;
  }
}

function expectedFee(gross: bigint | null, percent: number | null): bigint | null {
  if (gross === null || percent === null) return null;
  return (gross * BigInt(Math.round(percent * 100))) / 10_000n;
}

type SloState = "ok" | "warn" | "fail" | "unknown";
type SloRow = {
  label: string;
  target: string;
  observed: string;
  state: SloState;
};

function sloTone(state: SloState): { dot: string; text: string } {
  if (state === "fail") return { dot: "status-error", text: "text-error" };
  if (state === "warn") return { dot: "status-stale", text: "text-warn" };
  if (state === "ok") return { dot: "status-live", text: "text-ok" };
  return { dot: "status-idle", text: "text-muted" };
}

function severityTone(severity: OpsSeverity): { dot: string; text: string } {
  if (severity === "critical") return { dot: "status-error", text: "text-error" };
  if (severity === "warning") return { dot: "status-stale", text: "text-warn" };
  return { dot: "status-idle", text: "text-muted" };
}

export function OpsConsole({ viewer, host, initialData }: OpsConsoleProps) {
  const query = useOpsStatus(initialData);
  const [signingOut, setSigningOut] = useState(false);
  const data = query.data;

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut().catch(() => undefined);
    window.location.assign("/login?next=%2Fops");
  }

  const errorStatus = query.error instanceof OpsApiError ? query.error.status : null;

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <div className="shell flex min-h-[64px] flex-wrap items-center justify-between gap-4 py-2.5">
          <div className="flex items-center gap-3">
            <a href="/ops" aria-label="Operator console home" className="shrink-0">
              <Wordmark />
            </a>
            <span className="border border-ink px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
              Operator only
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-[10.5px] text-muted">
              {viewer.username ?? viewer.email}
            </span>
            <span className="hidden font-mono text-[10.5px] text-muted sm:inline">
              {data?.host ?? host}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={signOut}
              disabled={signingOut}
            >
              <LogOut aria-hidden="true" />
              {signingOut ? "signing out" : "sign out"}
            </Button>
          </div>
        </div>
      </header>

      <main id="main" className="shell pb-24">
        <section className="pt-10 lg:pt-14">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mono-label">Ops · private control surface</p>
              <h1 className="display mt-4 text-[clamp(40px,5.6vw,72px)]">
                Pool control,
                <br />
                <span className="text-muted">observed.</span>
              </h1>
              <p className="lede mt-5 text-[15px]">
                Read-only operator console for leases, verifier queues, fleet capability,
                zero-submit, settlement readiness and tree progress. There is no mutation path
                in this console.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 border border-ink px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em]">
                <span aria-hidden="true" className="status-dot status-live" />
                Operator only
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void query.refetch()}
                disabled={query.isFetching}
              >
                <RefreshCw aria-hidden="true" />
                {query.isFetching ? "syncing" : "refresh"}
              </Button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-line py-2.5 font-mono text-[10.5px] text-muted">
            <span>signed in {viewer.username ?? viewer.email}</span>
            <span>host {data?.host ?? host}</span>
            <span>snapshot {data ? stamp(data.generated_at) : "unknown"}</span>
            <span>coordinator {data ? stamp(data.coordinator?.observed_at) : "unknown"}</span>
          </div>
        </section>

        {query.isPending ? (
          <p className="mt-12 font-mono text-[11px] text-muted">Reading operator snapshot…</p>
        ) : null}

        {query.isError ? (
          <div className="mt-10 border-l border-error pl-3">
            <p className="text-[12.5px] text-error">
              {errorStatus === 403
                ? "Operator access denied."
                : errorStatus === 404
                  ? "Not found."
                  : "Operator snapshot unavailable."}
            </p>
            <p className="mt-1 max-w-[70ch] text-[11.5px] leading-relaxed text-muted">
              {errorStatus === 403
                ? "The session ended or this account is not in OPS_ALLOWED_USERS. Sign in again with an allowlisted operator account."
                : query.error instanceof Error
                  ? query.error.message
                  : "The protected ops endpoint did not answer."}
            </p>
            {errorStatus === 403 ? (
              <a href="/login?next=%2Fops" className="text-link mt-2 inline-flex text-[12px]">
                Operator sign in <span aria-hidden="true">→</span>
              </a>
            ) : null}
          </div>
        ) : null}

        {data ? <OpsSnapshot data={data} /> : null}
      </main>

      <footer className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-5 font-mono text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>Glyph Pool · private operator surface</span>
          <span>read-only · no customer data · no mutation path</span>
        </div>
      </footer>
    </div>
  );
}

function OpsSnapshot({ data }: { data: OpsStatus }) {
  const coordinator = data.coordinator;
  const pool = data.pool;
  const activity = data.activity;
  const verifier = data.verifier;
  const scheduler = data.scheduler;
  const bottlenecks = coordinator?.bottlenecks;

  return (
    <>
      <AlertsSection alerts={data.alerts} asOf={coordinator?.observed_at ?? data.generated_at} />

      <SloSection data={data} />

      <Panel
        id="overview"
        eyebrow="Snapshot"
        title="Pool in one line"
        asOf={coordinator?.observed_at ?? data.generated_at}
        note={
          pool.mode === "live"
            ? `Gateway reports live counters from ${label(pool.counters_source)}; snapshot age ${age(pool.age_secs)}.`
            : `Gateway mode ${label(pool.mode)}; counters source ${label(pool.counters_source)}. Rates and unknown fields stay explicit.`
        }
      >
        <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-3 xl:grid-cols-4">
          <Stat label="Epoch" value={count(pool.epoch)} />
          <Stat label="Tick" value={count(pool.tick)} />
          <Stat label="Submissions / hour" value={rate(activity?.submissions_per_hour)} />
          <Stat label="Accepted / hour" value={rate(activity?.accepted_per_hour)} />
          <Stat label="Rejected / hour" value={rate(activity?.rejected_total_per_hour)} />
          <Stat label="Active leases" value={count(pool.leases_active)} />
          <Stat label="Workers online" value={count(pool.workers_online)} />
          <Stat label="Verifier queue" value={count(verifier.queue_depth)} />
          <Stat label="Receipt lag" value={age(bottlenecks?.provider_receipt_lag_secs)} />
          <Stat label="Tree depth" value={count(data.tree.max_depth)} />
          <Stat label="Best score" value={count(data.tree.best_error)} />
          <Stat label="Best shift" value={count(data.tree.best_shift)} />
        </dl>
      </Panel>

      <ActivitySection data={data} asOf={activity?.generated_at ?? data.activity_source.fetched_at} />

      <LeaseSection
        coordinator={coordinator}
        scheduler={scheduler}
        identities={data.identities}
        asOf={coordinator?.observed_at ?? scheduler.fetched_at}
      />

      <FleetCapabilitySection data={data} asOf={coordinator?.observed_at ?? data.generated_at} />

      <VerifierSection verifier={verifier} asOf={verifier.fetched_at} />

      <QueueSection data={data} asOf={coordinator?.observed_at ?? data.generated_at} />

      <SubmissionSection
        coordinator={coordinator}
        asOf={coordinator?.observed_at ?? data.generated_at}
      />

      <TreeSection
        data={data}
        asOf={data.inventory_source.fetched_at ?? data.identities.fetched_at}
      />

      <FeeCostSeatSection
        data={data}
        asOf={data.accounting.fetched_at ?? data.payout.fetched_at ?? data.fees.fetched_at}
      />

      <SourcesSection data={data} />
    </>
  );
}

function AlertsSection({ alerts, asOf }: { alerts: OpsAlert[]; asOf: string | null }) {
  return (
    <section aria-labelledby="ops-alerts-title" className="section-rule mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="mono-label">Zero-submit and fleet alerts</p>
          <h2 id="ops-alerts-title" className="mt-1 text-[15px] font-medium">
            Operator alerts
          </h2>
        </div>
        <span className="font-mono text-[10px] text-muted">as of {stamp(asOf)}</span>
      </div>

      {alerts.length === 0 ? (
        <p className="mt-4 font-mono text-[10.5px] text-ok">
          No active operator alerts. The coordinator reports no zero-submit or queue breach.
        </p>
      ) : (
        <ul className="mt-4 grid gap-2">
          {alerts.map((alert) => {
            const tone = severityTone(alert.severity);
            return (
              <li key={`${alert.code}:${alert.message}`} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`status-dot mt-[7px] ${tone.dot}`}
                />
                <p className={`font-mono text-[10.5px] leading-relaxed ${tone.text}`}>
                  <span className="sr-only">{alert.severity}: </span>
                  <span className="uppercase tracking-[0.08em]">{alert.code}</span> · {alert.message}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function SloSection({ data }: { data: OpsStatus }) {
  const pool = data.pool;
  const coordinator = data.coordinator;
  const bottlenecks = coordinator?.bottlenecks;
  const activeWorkers = coordinator?.workers.active ?? data.fleet.active;
  const reconciliation = data.payout.last_reconciliation?.status ?? null;

  const indexerAge = pool.age_secs;
  const queueDepth = data.verifier.queue_depth;
  const oldestQueued = data.verifier.oldest_queue_age_secs;
  const zeroSubmit = bottlenecks?.zero_submit ?? null;
  const submitterDepth = bottlenecks?.submitter.queue_depth ?? null;
  const receiptLag = bottlenecks?.provider_receipt_lag_secs ?? null;
  const rejectRatio = coordinator?.submissions.reject_ratio ?? null;

  const rows: SloRow[] = [
    {
      label: "Indexer freshness",
      target: "snapshot ≤90 s; page >180 s",
      observed:
        indexerAge === null ? "unknown" : `${age(indexerAge)} snapshot age`,
      state:
        indexerAge === null
          ? "unknown"
          : indexerAge <= 90
            ? "ok"
            : indexerAge <= 180
              ? "warn"
              : "fail",
    },
    {
      label: "Gateway counters",
      target: "live, not stale or demo",
      observed: label(pool.mode),
      state:
        pool.mode === "live"
          ? "ok"
          : pool.mode === "stale"
            ? "warn"
            : pool.mode === "demo"
              ? "fail"
              : "unknown",
    },
    {
      label: "Worker coverage",
      target: "at least one active worker",
      observed: count(activeWorkers),
      state:
        activeWorkers === null ? "unknown" : activeWorkers > 0 ? "ok" : "fail",
    },
    {
      label: "Zero-submit",
      target: "no waiting work without a provider attempt",
      observed: yesNo(zeroSubmit),
      state: zeroSubmit === null ? "unknown" : zeroSubmit ? "fail" : "ok",
    },
    {
      label: "Verifier backlog",
      target: "oldest queued ≤120 s",
      observed:
        queueDepth === null
          ? "unknown"
          : `${count(queueDepth)} queued; oldest ${age(oldestQueued)}`,
      state:
        queueDepth === null
          ? "unknown"
          : queueDepth === 0
            ? "ok"
            : (oldestQueued ?? 0) > 120
              ? "fail"
              : "warn",
    },
    {
      label: "Submitter backlog",
      target: "≤100 non-terminal submissions",
      observed: count(submitterDepth),
      state: submitterDepth === null ? "unknown" : submitterDepth <= 100 ? "ok" : "warn",
    },
    {
      label: "Provider receipt lag",
      target: "oldest in-flight ≤600 s",
      observed: age(receiptLag),
      state: receiptLag === null ? "unknown" : receiptLag <= 600 ? "ok" : "warn",
    },
    {
      label: "Provider reject ratio",
      target: "below 50% of decided submissions",
      observed: percent(rejectRatio),
      state: rejectRatio === null ? "unknown" : rejectRatio < 0.5 ? "ok" : "warn",
    },
    {
      label: "Seat inventory",
      target: "qualified seats indexed",
      observed:
        pool.seats.active === null
          ? "unknown"
          : `${count(pool.seats.active)}/${count(pool.seats.target)} active`,
      state:
        pool.seats.known === null
          ? "unknown"
          : pool.seats.known
            ? "ok"
            : "warn",
    },
    {
      label: "Settlement reconciliation",
      target: "last report zero_variance",
      observed: label(reconciliation),
      state:
        reconciliation === null
          ? "unknown"
          : reconciliation === "zero_variance"
            ? "ok"
            : reconciliation === "unmatched_receipts"
              ? "warn"
              : "fail",
    },
    {
      label: "Fee configuration",
      target: "pool and provider fee configured",
      observed:
        data.fees.pool_percent === null && data.fees.provider_percent === null
          ? "unknown"
          : `pool ${pct(data.fees.pool_percent)} · provider ${pct(data.fees.provider_percent)}`,
      state:
        data.fees.pool_percent !== null && data.fees.provider_percent !== null
          ? "ok"
          : "unknown",
    },
  ];

  return (
    <Panel
      id="slo"
      eyebrow="Service levels"
      title="Day-0 SLO readiness (point in time)"
      asOf={coordinator?.observed_at ?? data.generated_at}
      note="Point-in-time checks only. Burn-rate SLOs and error budgets live in Prometheus and docs/ops-day0/slo.md; the services expose no HTTP histogram, so these rows do not claim a p99."
    >
      <div className="overflow-x-auto border-t border-line">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                SLO
              </th>
              <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Target
              </th>
              <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Observed
              </th>
              <th className="py-2 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                State
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const tone = sloTone(row.state);
              return (
                <tr key={row.label} className="border-b border-line-soft align-top">
                  <td className="py-1.5 pr-3 text-[11px]">{row.label}</td>
                  <td className="py-1.5 pr-3 font-mono text-[10.5px] text-muted">{row.target}</td>
                  <td className="py-1.5 pr-3 font-mono text-[10.5px]">{row.observed}</td>
                  <td className="py-1.5 font-mono text-[10.5px]">
                    <span className={`inline-flex items-center gap-1.5 ${tone.text}`}>
                      <span aria-hidden="true" className={`status-dot ${tone.dot}`} />
                      {row.state}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ActivitySection({ data, asOf }: { data: OpsStatus; asOf: string | null }) {
  const activity = data.activity;
  const rejected = activity?.rejected ?? [];

  return (
    <Panel
      id="activity"
      eyebrow="Throughput"
      title="Submissions, acceptances and rejection reasons"
      asOf={asOf}
      note={
        activity
          ? `Rate window ${age(activity.window_secs)} · gateway ${activity.sources.gateway} · verifier ${activity.sources.verifier}${activity.detail ? ` · ${activity.detail}` : ""}`
          : data.activity_source.detail ?? "Activity counters unavailable; all rates are unknown."
      }
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
        <Stat label="Submissions / hour" value={rate(activity?.submissions_per_hour)} />
        <Stat label="Accepted / hour" value={rate(activity?.accepted_per_hour)} />
        <Stat label="Rejected / hour" value={rate(activity?.rejected_total_per_hour)} />
        <Stat label="Rejected window" value={age(activity?.rejected_window_secs)} />
      </dl>

      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-medium">Rejection reasons</h3>
          <span className="font-mono text-[10px] text-muted">
            {activity ? `${rejected.length} reason${rejected.length === 1 ? "" : "s"}` : "unknown"}
          </span>
        </div>

        {rejected.length === 0 ? (
          <p className="mt-2 font-mono text-[10.5px] text-muted">
            {activity
              ? "No rejection reasons observed inside the current verifier window."
              : "Verifier reason counters are unavailable."}
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto border-t border-line">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Reason
                  </th>
                  <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Count
                  </th>
                  <th className="py-2 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Per hour
                  </th>
                </tr>
              </thead>
              <tbody>
                {rejected.map((row) => (
                  <tr key={row.reason} className="border-b border-line-soft">
                    <td className="py-1.5 pr-3 font-mono text-[11px]">{formatReason(row.reason)}</td>
                    <td className="tabular py-1.5 pr-3 text-right font-mono text-[11px]">
                      {count(row.count)}
                    </td>
                    <td className="tabular py-1.5 text-right font-mono text-[11px]">
                      {rate(row.per_hour)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Panel>
  );
}

function LeaseSection({
  coordinator,
  scheduler,
  identities,
  asOf,
}: {
  coordinator: OpsCoordinator | null;
  scheduler: OpsStatus["scheduler"];
  identities: OpsStatus["identities"];
  asOf: string | null;
}) {
  const leases = coordinator?.leases;
  const workers = coordinator?.workers;
  const last = scheduler.last_selection;

  return (
    <Panel
      id="leases"
      eyebrow="Work"
      title="Active leases and identities"
      asOf={asOf}
      note="Lease and identity counts come from the coordinator read-only inventory. The scheduler reports the most recent grant only; there is no lease list endpoint."
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
        <Stat label="Active leases" value={count(leases?.active)} />
        <Stat label="Oldest lease" value={age(leases?.oldest_age_secs)} />
        <Stat label="Expired open" value={count(leases?.expired_open)} />
        <Stat label="Free identities" value={count(coordinator?.free_identities)} />
        <Stat label="Issued leases" value={count(leases?.issued)} />
        <Stat label="Oldest issued" value={age(leases?.oldest_issued_age_secs)} />
        <Stat label="Idle workers" value={count(workers?.idle)} />
        <Stat label="Worker idle" value={age(workers?.idle_seconds)} />
      </dl>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
            <h3 className="text-[13px] font-medium">Last granted lease</h3>
            <span className="font-mono text-[10px] text-muted">scheduler</span>
          </div>
          {!last ? (
            <p className="mt-3 font-mono text-[10.5px] leading-relaxed text-muted">
              No grant observed by this scheduler process. Values are unknown.
            </p>
          ) : (
            <dl className="mt-2">
              <KV label="Worker" value={label(last.worker_id)} />
              <KV label="Mode" value={label(last.device_mode)} />
              <KV label="Identity" value={label(last.identity)} />
              <KV label="Parent reason" value={label(last.parent_reason)} />
              <KV label="Seat reason" value={label(last.seat_reason)} />
              <KV label="Phase" value={label(last.phase)} />
              <KV label="Parent tick" value={count(last.parent_tick)} />
              <KV label="Anchor tick" value={count(last.anchor_tick)} />
              <KV label="Parent index" value={count(last.parent_index)} />
              <KV
                label="Search arm"
                value={
                  last.arm_l === null && last.arm_k === null
                    ? "unknown"
                    : `L${count(last.arm_l)} K${count(last.arm_k)}`
                }
              />
            </dl>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
            <h3 className="text-[13px] font-medium">Identity state</h3>
            <span className="font-mono text-[10px] text-muted">
              {identities.total === null ? "unknown total" : `${identities.total} indexed`}
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-6">
            <KV label="Qualified" value={count(identities.qualified)} />
            <KV label="Stale predictions" value={count(identities.stale)} />
            <KV label="Prediction required" value={count(identities.prediction_required)} />
            <KV label="Rows shown" value={count(identities.top.length)} />
          </dl>

          {identities.top.length === 0 ? (
            <p className="mt-3 font-mono text-[10.5px] text-muted">
              No prediction rows available; identity best shift and score are unknown.
            </p>
          ) : (
            <div className="mt-3 max-h-[280px] overflow-auto border-t border-line">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-paper">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                      Identity
                    </th>
                    <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                      Shift
                    </th>
                    <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                      Score
                    </th>
                    <th className="py-2 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                      Fresh
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {identities.top.map((row) => (
                    <tr key={row.identity} className="border-b border-line-soft">
                      <td
                        className="max-w-[200px] truncate py-1.5 pr-3 font-mono text-[10.5px]"
                        title={row.identity}
                      >
                        {row.identity}
                      </td>
                      <td className="tabular py-1.5 pr-3 text-right font-mono text-[10.5px]">
                        {count(row.best_shift)}
                      </td>
                      <td className="tabular py-1.5 pr-3 text-right font-mono text-[10.5px]">
                        {count(row.best_error)}
                      </td>
                      <td className="py-1.5 text-right font-mono text-[10.5px]">
                        {yesNo(row.fresh)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

function FleetCapabilitySection({ data, asOf }: { data: OpsStatus; asOf: string | null }) {
  const fleet = data.fleet;
  const scheduler = data.scheduler;
  const workers = data.coordinator?.workers;
  const budgets = scheduler.capability_budgets;
  const last = scheduler.last_selection;
  const modesKnown = [fleet.cpu, fleet.gpu, fleet.both, fleet.unknown].some(
    (value) => value !== null,
  );

  return (
    <Panel
      id="fleet"
      eyebrow="Workers"
      title="Fleet and capability sizing"
      asOf={asOf}
      note={fleet.detail}
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4 xl:grid-cols-8">
        <Stat label="CPU" value={count(fleet.cpu)} />
        <Stat label="GPU" value={count(fleet.gpu)} />
        <Stat label="Both" value={count(fleet.both)} />
        <Stat label="Mode unknown" value={count(fleet.unknown)} />
        <Stat label="Active workers" value={count(fleet.active)} />
        <Stat label="Stale workers" value={count(workers?.stale)} />
        <Stat label="Disabled workers" value={count(workers?.disabled)} />
        <Stat label="Gateway online" value={count(fleet.gateway_online)} />
      </dl>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
            <h3 className="text-[13px] font-medium">Capability budgets</h3>
            <span className="font-mono text-[10px] text-muted">
              scheduler {scheduler.up ? "up" : "unavailable"}
            </span>
          </div>
          <dl className="mt-2">
            <KV label="CPU nonce count" value={count(budgets.cpu_nonce_count)} />
            <KV label="GPU nonce count" value={count(budgets.gpu_nonce_count)} />
            <KV label="GPU parent nonce count" value={count(budgets.gpu_parent_nonce_count)} />
            <KV label="Last granted mode" value={label(fleet.last_mode)} />
            <KV label="Idle workers" value={count(workers?.idle)} />
          </dl>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2">
            <h3 className="text-[13px] font-medium">Last capability-selected lease</h3>
            <span className="font-mono text-[10px] text-muted">most recent grant</span>
          </div>
          {!last ? (
            <p className="mt-3 font-mono text-[10.5px] leading-relaxed text-muted">
              No grant observed by this scheduler process. Worker identity, mode and phase are
              unknown.
            </p>
          ) : (
            <dl className="mt-2">
              <KV label="Worker" value={label(last.worker_id)} />
              <KV label="Mode" value={label(last.device_mode)} />
              <KV label="Identity" value={label(last.identity)} />
              <KV label="Phase" value={label(last.phase)} />
              <KV label="Seat reason" value={label(last.seat_reason)} />
              <KV label="Parent reason" value={label(last.parent_reason)} />
              <KV
                label="Search arm"
                value={
                  last.arm_l === null && last.arm_k === null
                    ? "unknown"
                    : `L${count(last.arm_l)} K${count(last.arm_k)}`
                }
              />
            </dl>
          )}
        </div>
      </div>

      <p className="mt-5 font-mono text-[10px] leading-relaxed text-muted">
        Mode telemetry:{" "}
        {modesKnown
          ? "device-mode counts are present in the gateway summary."
          : "the gateway summary exposes one online-worker count, not a per-mode or per-version breakdown."}{" "}
        Per-worker engine, variant, CPU-thread and GPU-count inventory is a read-only SQL check in
        docs/ops-day0/fleet-capability.md; this console does not infer it.
      </p>
    </Panel>
  );
}

function VerifierSection({ verifier, asOf }: { verifier: OpsStatus["verifier"]; asOf: string | null }) {
  return (
    <Panel
      id="verifier"
      eyebrow="Trust boundary"
      title="Verifier queue and latency"
      asOf={asOf}
      note={
        verifier.up
          ? "Queue and oldest age come from the coordinator inventory; latency is the process-lifetime mean of verifier reason duration counters."
          : verifier.detail ?? "Verifier metrics unavailable; queue and latency are unknown."
      }
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="Queue depth" value={count(verifier.queue_depth)} />
        <Stat label="Oldest queued" value={age(verifier.oldest_queue_age_secs)} />
        <Stat label="In flight" value={count(verifier.in_flight)} />
        <Stat label="Requests" value={count(verifier.requests_total)} />
        <Stat label="Mean verify" value={millis(verifier.average_verify_ms)} />
        <Stat label="Cache hit" value={percent(verifier.cache_hit_ratio)} />
      </dl>

      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-medium">Verifier outcomes</h3>
          <span className="font-mono text-[10px] text-muted">
            replays {count(verifier.replays_total)} · cache {count(verifier.cache_hits)}/
            {count(verifier.cache_misses)}
          </span>
        </div>

        {verifier.reasons.length === 0 ? (
          <p className="mt-2 font-mono text-[10.5px] text-muted">
            {verifier.up
              ? "No non-ok verifier reason counters observed."
              : "Verifier reason counters unavailable."}
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto border-t border-line">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Outcome
                  </th>
                  <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Total
                  </th>
                  <th className="py-2 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Mean
                  </th>
                </tr>
              </thead>
              <tbody>
                {verifier.reasons.map((row) => (
                  <tr key={row.reason} className="border-b border-line-soft">
                    <td className="py-1.5 pr-3 font-mono text-[11px]">{formatReason(row.reason)}</td>
                    <td className="tabular py-1.5 pr-3 text-right font-mono text-[11px]">
                      {count(row.total)}
                    </td>
                    <td className="tabular py-1.5 text-right font-mono text-[11px]">
                      {millis(row.avg_ms)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Panel>
  );
}

function QueueSection({ data, asOf }: { data: OpsStatus; asOf: string | null }) {
  const bottlenecks = data.coordinator?.bottlenecks;
  const services = [
    { name: "Gateway", value: bottlenecks?.gateway },
    { name: "Indexer", value: bottlenecks?.indexer },
    { name: "Scheduler", value: bottlenecks?.scheduler },
    { name: "Verifier", value: bottlenecks?.verifier },
    { name: "Submitter", value: bottlenecks?.submitter },
    { name: "Database", value: bottlenecks?.database },
  ];
  const zeroSubmit = bottlenecks?.zero_submit ?? null;

  return (
    <Panel
      id="queues"
      eyebrow="Backpressure"
      title="Queues and zero-submit"
      asOf={asOf}
      note="Queue depth, oldest wait and poll latency come from the coordinator's read-only inventory. The zero-submit window is COORDINATOR_ZERO_SUBMIT_SECS (default 600 s); this page cannot read the configured value."
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4 xl:grid-cols-8">
        <Stat label="Submitted last window" value={count(bottlenecks?.submitted_last_window)} />
        <Stat label="Submitted / min" value={rate(bottlenecks?.submission_rate_per_minute)} />
        <Stat label="Rejected / min" value={rate(bottlenecks?.rejection_rate_per_minute)} />
        <Stat label="Accepted unsubmitted" value={count(bottlenecks?.accepted_unsubmitted)} />
        <Stat
          label="Oldest accepted"
          value={age(bottlenecks?.oldest_accepted_unsubmitted_age_secs)}
        />
        <Stat label="Oldest candidate" value={age(bottlenecks?.oldest_candidate_age_secs)} />
        <Stat label="Receipt lag" value={age(bottlenecks?.provider_receipt_lag_secs)} />
        <Stat label="Verifier in flight" value={count(bottlenecks?.verifier_in_flight)} />
      </dl>

      <div className="mt-5 overflow-x-auto border-t border-line">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Service
              </th>
              <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Queue depth
              </th>
              <th className="py-2 pr-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Oldest
              </th>
              <th className="py-2 text-right font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                Poll latency
              </th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.name} className="border-b border-line-soft">
                <td className="py-1.5 pr-3 font-mono text-[10.5px]">{service.name}</td>
                <td className="tabular py-1.5 pr-3 text-right font-mono text-[10.5px]">
                  {count(service.value?.queue_depth)}
                </td>
                <td className="tabular py-1.5 pr-3 text-right font-mono text-[10.5px]">
                  {age(service.value?.oldest_queue_age_secs)}
                </td>
                <td className="tabular py-1.5 text-right font-mono text-[10.5px]">
                  {millis(service.value?.latency_ms)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 border-l border-line pl-3">
        <p
          className={`font-mono text-[11px] leading-relaxed ${
            zeroSubmit === true ? "text-error" : zeroSubmit === false ? "text-ok" : "text-muted"
          }`}
        >
          Zero-submit: {yesNo(zeroSubmit)}.{" "}
          {zeroSubmit === true
            ? "Work is waiting and no provider submission was attempted inside the window. Use the zero-submit runbook; do not restart the submitter."
            : zeroSubmit === false
              ? "The coordinator observed at least one submission attempt inside the window, or no work was waiting."
              : "Zero-submit state is unknown because the coordinator inventory is unavailable."}
        </p>
        <p className="mt-1 font-mono text-[10px] text-muted">
          Accepted unsubmitted {count(bottlenecks?.accepted_unsubmitted)} · oldest{" "}
          {age(bottlenecks?.oldest_accepted_unsubmitted_age_secs)} · breaker{" "}
          {yesNo(data.coordinator?.submissions.breaker_open)} · idle workers{" "}
          {count(bottlenecks?.workers_idle)}
        </p>
      </div>
    </Panel>
  );
}

function SubmissionSection({
  coordinator,
  asOf,
}: {
  coordinator: OpsCoordinator | null;
  asOf: string | null;
}) {
  const submissions = coordinator?.submissions;
  const bottlenecks = coordinator?.bottlenecks;

  return (
    <Panel
      id="submissions"
      eyebrow="Provider path"
      title="Submitter queue and receipt lag"
      asOf={asOf}
      note="Counts and ages come from the coordinator's read-only inventory and submitter status. No provider submission is triggered here."
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="Submitter queue" value={count(bottlenecks?.submitter.queue_depth)} />
        <Stat label="Oldest queued" value={age(bottlenecks?.submitter.oldest_queue_age_secs)} />
        <Stat label="Accepted unsubmitted" value={count(bottlenecks?.accepted_unsubmitted)} />
        <Stat
          label="Oldest accepted"
          value={age(bottlenecks?.oldest_accepted_unsubmitted_age_secs)}
        />
        <Stat label="Receipt lag" value={age(bottlenecks?.provider_receipt_lag_secs)} />
        <Stat label="Submitted / min" value={rate(bottlenecks?.submission_rate_per_minute)} />
        <Stat label="Rejected / min" value={rate(bottlenecks?.rejection_rate_per_minute)} />
        <Stat label="Submitted last window" value={count(bottlenecks?.submitted_last_window)} />
        <Stat label="Breaker" value={yesNo(submissions?.breaker_open)} />
        <Stat label="Reject ratio" value={percent(submissions?.reject_ratio)} />
        <Stat label="Submitter mode" value={label(submissions?.mode)} />
        <Stat label="Source" value={submissions?.source_ok === null ? "unknown" : yesNo(submissions?.source_ok)} />
      </dl>

      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <dl>
          <KV label="Total" value={count(submissions?.total)} />
          <KV label="Pending" value={count(submissions?.pending)} />
          <KV label="Accepted" value={count(submissions?.accepted)} />
        </dl>
        <dl>
          <KV label="Rejected" value={count(submissions?.rejected)} />
          <KV label="Expired" value={count(submissions?.expired)} />
          <KV label="Retracted" value={count(submissions?.retracted)} />
        </dl>
        <dl>
          <KV label="Retryable" value={count(submissions?.retryable)} />
          <KV label="Accepted / min" value={rate(submissions?.accepted_per_minute)} />
          <KV label="Rejected / min" value={rate(submissions?.rejected_per_minute)} />
        </dl>
        <dl>
          <KV label="Breaker reason" value={label(submissions?.breaker_reason)} />
          <KV label="Zero-submit" value={yesNo(bottlenecks?.zero_submit)} />
          <KV label="Actions mode" value={label(coordinator?.actions.mode)} />
        </dl>
      </div>
    </Panel>
  );
}

function TreeSection({ data, asOf }: { data: OpsStatus; asOf: string | null }) {
  const tree = data.tree;
  const inventory = data.inventory;

  return (
    <Panel
      id="tree"
      eyebrow="Lineage"
      title="Tree depth, best score and shift"
      asOf={asOf}
      note={tree.detail}
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="Tree depth" value={count(tree.max_depth)} />
        <Stat label="Best score" value={count(tree.best_error)} />
        <Stat label="Best shift" value={count(tree.best_shift)} />
        <Stat label="Tree nodes" value={count(tree.tree_nodes)} />
        <Stat label="Roots indexed" value={count(tree.roots_indexed)} />
        <Stat label="Parent ANNs" value={count(tree.parent_anns)} />
      </dl>

      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <dl>
          <KV label="Best identity" value={label(tree.best_identity)} />
          <KV label="Inventory epoch" value={count(inventory?.epoch)} />
          <KV label="Assignments" value={count(inventory?.assignments)} />
          <KV label="Qualified" value={count(inventory?.qualified)} />
        </dl>
        <dl>
          <KV label="Live assignments" value={count(inventory?.live)} />
          <KV label="Should mine for" value={count(inventory?.should_mine_for)} />
          <KV label="Computors" value={count(inventory?.computor_count)} />
          <KV
            label="Feed errors"
            value={
              inventory === null
                ? "unknown"
                : inventory.last_errors.length > 0
                  ? inventory.last_errors.join(", ")
                  : "none"
            }
          />
        </dl>
      </div>
    </Panel>
  );
}

function FeeCostSeatSection({ data, asOf }: { data: OpsStatus; asOf: string | null }) {
  const { pool, inventory, accounting, payout, fees } = data;
  const cycle = accounting.cycle;
  const reconciliation = payout.last_reconciliation?.status ?? null;
  const reconciliationEpoch = payout.last_reconciliation?.epoch ?? null;
  const lastClosedEpoch = payout.recent_closed_epochs[0] ?? null;

  const gross = amount(cycle?.gross_qu);
  const expectedProviderFee = expectedFee(gross, fees.provider_percent);
  const actualProviderFee = amount(cycle?.provider_fee_qu);
  const expectedPoolFee = expectedFee(gross, fees.pool_percent);
  const actualPoolFee = amount(cycle?.pool_fee_qu);
  const feeIntegrity =
    expectedProviderFee === null || actualProviderFee === null ||
    expectedPoolFee === null || actualPoolFee === null
      ? null
      : expectedProviderFee === actualProviderFee && expectedPoolFee === actualPoolFee;

  const providerFee = amount(cycle?.provider_fee_qu);
  const poolFee = amount(cycle?.pool_fee_qu);
  const operationsFee = amount(cycle?.operations_fee_qu);
  const feeComposition =
    providerFee === null || poolFee === null || operationsFee === null
      ? null
      : providerFee + poolFee === operationsFee;

  const unmatchedRevenue = amount(payout.unmatched_revenue_total_qu);
  const costPerAccepted = amount(cycle?.cost_per_accepted_qu);

  const checks: { label: string; state: SloState; detail: string }[] = [
    {
      label: "Seat telemetry",
      state:
        pool.seats.known === null ? "unknown" : pool.seats.known ? "ok" : "warn",
      detail:
        pool.seats.active === null
          ? "qualified seat count is not indexed"
          : `${count(pool.seats.active)} of ${count(pool.seats.target)} target seats active`,
    },
    {
      label: "Fee configuration",
      state:
        fees.pool_percent === null || fees.provider_percent === null ? "unknown" : "ok",
      detail: `pool ${pct(fees.pool_percent)} · provider ${pct(fees.provider_percent)}`,
    },
    {
      label: "Provider fee contract",
      state:
        fees.provider_percent === null
          ? "unknown"
          : Math.abs(fees.provider_percent - 6) < 0.001
            ? "ok"
            : "fail",
      detail:
        fees.provider_percent === null
          ? "provider fee not reported"
          : `${pct(fees.provider_percent)} reported; contract baseline is 6%`,
    },
    {
      label: "Cycle fee integrity",
      state: feeIntegrity === null ? "unknown" : feeIntegrity ? "ok" : "fail",
      detail:
        feeIntegrity === null
          ? "cycle, gross or fee amounts are unavailable"
          : feeIntegrity
            ? "provider and pool fees match the configured percentages"
            : "cycle provider/pool fee amounts do not match the configured percentages",
    },
    {
      label: "Operations fee composition",
      state: feeComposition === null ? "unknown" : feeComposition ? "ok" : "fail",
      detail:
        feeComposition === null
          ? "provider, pool or operations fee is unavailable"
          : feeComposition
            ? "operations fee equals provider plus pool fee"
            : "operations fee differs from provider plus pool fee",
    },
    {
      label: "PPLNS not pre-promised",
      state:
        accounting.payouts_promised === null
          ? "unknown"
          : accounting.payouts_promised
            ? "fail"
            : "ok",
      detail:
        accounting.payouts_promised === null
          ? "accounting promise flag unavailable"
          : accounting.payouts_promised
            ? "accounting reports a promised payout; launch is PPLNS only"
            : "accounting reports no promised payout",
    },
    {
      label: "Settlement reconciliation",
      state:
        reconciliation === null
          ? "unknown"
          : reconciliation === "zero_variance"
            ? "ok"
            : reconciliation === "unmatched_receipts"
              ? "warn"
              : "fail",
      detail:
        reconciliation === null
          ? "no reconciliation report is available"
          : `last status ${reconciliation}${
              reconciliationEpoch === null ? "" : ` at epoch ${count(reconciliationEpoch)}`
            }`,
    },
    {
      label: "Unmatched revenue",
      state:
        unmatchedRevenue === null ? "unknown" : unmatchedRevenue === 0n ? "ok" : "warn",
      detail:
        unmatchedRevenue === null
          ? "unmatched revenue total unavailable"
          : qu(payout.unmatched_revenue_total_qu),
    },
    {
      label: "Cost per accepted",
      state:
        costPerAccepted === null ? "unknown" : costPerAccepted > 0n ? "ok" : "warn",
      detail:
        costPerAccepted === null
          ? "no closed cycle cost figure"
          : qu(cycle?.cost_per_accepted_qu),
    },
  ];

  return (
    <Panel
      id="fees"
      eyebrow="Economics"
      title="Fee, cost and seat readiness"
      asOf={asOf}
      note="Read-only accounting, payout and gateway fee surfaces. These are observed cycle values, not a forecast or a price list; the provider fee is a pass-through cost and PPLNS pays only received revenue."
    >
      <dl className="grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4 xl:grid-cols-8">
        <Stat label="Seat target" value={count(pool.seats.target)} />
        <Stat label="Seats active" value={count(pool.seats.active)} />
        <Stat label="Seat inventory" value={yesNo(pool.seats.known)} />
        <Stat label="Qualified" value={count(inventory?.qualified)} />
        <Stat label="Assignments" value={count(inventory?.assignments)} />
        <Stat label="Live assignments" value={count(inventory?.live)} />
        <Stat label="Should mine for" value={count(inventory?.should_mine_for)} />
        <Stat label="Computors" value={count(inventory?.computor_count)} />
      </dl>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="border-b border-line pb-2 text-[13px] font-medium">Fees and balances</h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-6">
            <KV label="Pool fee" value={pct(fees.pool_percent)} />
            <KV label="Provider fee" value={pct(fees.provider_percent)} />
            <KV label="Balances reported" value={count(inventory?.balances_reported)} />
            <KV label="Balances missing" value={count(inventory?.balances_missing)} />
            <KV label="Total balance" value={qu(String(inventory?.total_balance_qu ?? ""))} />
            <KV label="Accounting epoch" value={count(accounting.epoch)} />
            <KV label="Cycle status" value={label(cycle?.status)} />
            <KV label="Operations fee rate" value={ppmPercent(cycle?.operations_fee_ppm)} />
          </dl>
        </div>

        <div>
          <h3 className="border-b border-line pb-2 text-[13px] font-medium">
            Payout and reconciliation
          </h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-6">
            <KV label="Closed epochs" value={count(payout.closed_epoch_count)} />
            <KV
              label="Last closed epoch"
              value={
                lastClosedEpoch === null
                  ? "unknown"
                  : `${count(lastClosedEpoch.epoch)} · ${qu(lastClosedEpoch.gross_qu)}`
              }
            />
            <KV label="Intents" value={count(payout.intents.intents_total)} />
            <KV label="Planned" value={qu(payout.intents.planned_qu)} />
            <KV label="Paid" value={qu(payout.intents.paid_qu)} />
            <KV label="Approved" value={qu(payout.intents.approved_qu)} />
            <KV label="Instruction ready" value={qu(payout.intents.instruction_ready_qu)} />
            <KV label="Unmatched revenue" value={qu(payout.unmatched_revenue_total_qu)} />
            <KV label="Last reconciliation" value={label(reconciliation)} />
            <KV label="Reconciled at" value={stamp(payout.last_reconciliation?.created_at)} />
          </dl>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
          <h3 className="text-[13px] font-medium">Accounting cycle</h3>
          <span className="font-mono text-[10px] text-muted">
            {accounting.up ? `epoch ${count(accounting.epoch)}` : accounting.detail ?? "unavailable"}
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-px border-y border-line bg-line-soft sm:grid-cols-4">
          <Stat label="Gross" value={qu(cycle?.gross_qu)} />
          <Stat label="Provider fee" value={qu(cycle?.provider_fee_qu)} />
          <Stat label="Pool fee" value={qu(cycle?.pool_fee_qu)} />
          <Stat label="Operations fee" value={qu(cycle?.operations_fee_qu)} />
          <Stat label="Distributable" value={qu(cycle?.distributable_qu)} />
          <Stat label="Reserve" value={qu(cycle?.reserve_qu)} />
          <Stat label="Cost / accepted" value={qu(cycle?.cost_per_accepted_qu)} />
          <Stat label="Reward / accepted" value={qu(cycle?.reward_per_accepted_qu)} />
        </dl>
        <div className="mt-2 grid grid-cols-2 gap-x-6 sm:grid-cols-4">
          <KV label="Eligible" value={count(cycle?.eligible_count)} />
          <KV label="Excluded" value={count(cycle?.excluded_count)} />
          <KV label="Attempts" value={count(cycle?.attempt_count)} />
          <KV label="Accepted" value={count(cycle?.accepted_count)} />
          <KV label="Improved" value={count(cycle?.improved_count)} />
          <KV label="Accept / attempt" value={ppmPercent(cycle?.accepted_per_attempt_ppm)} />
          <KV label="Weight rows" value={count(accounting.weights.rows)} />
          <KV label="Total weight" value={accounting.weights.total_weight ?? "unknown"} />
        </div>
      </div>

      <div className="mt-6">
        <h3 className="border-b border-line pb-2 text-[13px] font-medium">Readiness checks</h3>
        <ul className="mt-2 grid gap-2">
          {checks.map((check) => {
            const tone = sloTone(check.state);
            return (
              <li key={check.label} className="flex items-start gap-2">
                <span aria-hidden="true" className={`status-dot mt-[7px] ${tone.dot}`} />
                <p className="font-mono text-[10.5px] leading-relaxed">
                  <span className={`uppercase tracking-[0.08em] ${tone.text}`}>
                    {check.state}
                  </span>{" "}
                  · {check.label} · {check.detail}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </Panel>
  );
}

function SourcesSection({ data }: { data: OpsStatus }) {
  return (
    <Panel
      id="sources"
      eyebrow="Operational"
      title="Logs, raw sources and data timestamps"
      asOf={data.generated_at}
      note="External log and dashboard links are configured with OPS_LOGS_URL, OPS_METRICS_URL and OPS_RUNBOOK_URL. Raw links stay behind the same operator allowlist."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h3 className="border-b border-line pb-2 text-[13px] font-medium">Links</h3>
          <ul className="mt-2">
            {data.links.map((link) => (
              <li key={link.label} className="border-b border-line-soft py-2">
                {link.href ? (
                  <a
                    href={link.href}
                    target={link.href.startsWith("http") ? "_blank" : undefined}
                    rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                    className="text-link inline-flex items-baseline gap-1 text-[12px]"
                  >
                    {link.label}
                    <ArrowUpRight aria-hidden="true" className="size-3" />
                  </a>
                ) : (
                  <span className="text-[12px] text-muted">{link.label} · not configured</span>
                )}
                <p className="mt-0.5 break-all font-mono text-[10px] text-muted">{link.note}</p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="border-b border-line pb-2 text-[13px] font-medium">Source health</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Source
                  </th>
                  <th className="py-2 pr-3 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    State
                  </th>
                  <th className="py-2 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-muted">
                    Fetched
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.sources.map((source) => (
                  <tr key={source.name} className="border-b border-line-soft align-top">
                    <td className="py-1.5 pr-3 font-mono text-[10.5px]">{source.name}</td>
                    <td className="py-1.5 pr-3 font-mono text-[10.5px]">
                      <span className={source.ok ? "text-ok" : "text-error"}>
                        {source.ok ? "ok" : source.status ? `HTTP ${source.status}` : "unavailable"}
                      </span>
                      {source.detail ? (
                        <span className="mt-0.5 block max-w-[28ch] text-[10px] text-muted">
                          {source.detail}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-1.5 font-mono text-[10.5px] text-muted">
                      {stamp(source.fetched_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-muted">
            Source checks: {data.sources.filter((source) => source.ok).length}/
            {data.sources.length} ok. Unknown values are shown as unknown; nothing is zero-filled.
          </p>
        </div>
      </div>
    </Panel>
  );
}

function Panel({
  id,
  eyebrow,
  title,
  asOf,
  note,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  asOf: string | null | undefined;
  note?: string | null;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="section-rule mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="mono-label">{eyebrow}</p>
          <h2 id={`${id}-title`} className="mt-1 text-[15px] font-medium">
            {title}
          </h2>
        </div>
        <span className="font-mono text-[10px] text-muted">as of {stamp(asOf)}</span>
      </div>
      {note ? (
        <p className="mt-2 max-w-[82ch] font-mono text-[10px] leading-relaxed text-muted">{note}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper px-3 py-3">
      <dt className="mono-label">{label}</dt>
      <dd className="tabular mt-1 font-mono text-[15px]">{value}</dd>
    </div>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="tabular max-w-[26ch] truncate text-right font-mono text-[11px]">{value}</dd>
    </div>
  );
}
