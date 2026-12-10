import Link from "next/link";
import {
  CpuIcon,
  DangerTriangleIcon,
  MonitorIcon,
  ServerSquareIcon,
} from "@solar-icons/react/outline";

import { HudPanel, PixelPageHeader } from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
import { formatInteger } from "@/components/features/ledger/format";
import type { Credit, CreditsPage } from "@/components/features/ledger/types";
import { formatHashrate, formatTimestamp } from "@/components/features/miner/format";
import type { ApiFailure, Rig, RigDevice } from "@/components/features/miner/types";
import { Button } from "@/components/ui/button";

import type { DashboardPoolStats } from "./api.server";
import {
  DASH,
  detailsFor,
  deviceKind,
  devicesFor,
  epochForCredits,
  summarize,
  type WorkerSelection,
} from "./data";
import { DashboardLiveProvider, HashrateGraph, PerformancePanel } from "./live";

function text(value: string | null | undefined): string {
  return value && value.length > 0 ? value : DASH;
}

function count(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? new Intl.NumberFormat("en-US").format(value)
    : DASH;
}

function rate(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return DASH;
  return formatHashrate(String(value));
}

function stamp(value: string | null | undefined): string {
  const formatted = formatTimestamp(value);
  return formatted === "not reported" ? DASH : formatted;
}

function decimal(value: number | null | undefined, digits = 1, suffix = ""): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return DASH;
  return `${value.toFixed(digits)}${suffix}`;
}

function clock(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return DASH;
  return `${Math.round(value)} MHz`;
}

function duration(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return DASH;
  const total = Math.floor(value);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function instant(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return DASH;
  const formatted = formatTimestamp(new Date(value));
  return formatted === "not reported" ? DASH : formatted;
}

function memory(device: RigDevice): string {
  const used = decimal(device.memoryUsedMb, 0);
  const total = decimal(device.memoryTotalMb, 0);
  if (used === DASH && total === DASH) return DASH;
  return `${used} / ${total} MB`;
}

function fan(device: RigDevice): string {
  const percent = decimal(device.fanPercent, 0, "%");
  const rpm = decimal(device.fanRpm, 0, " rpm");
  if (percent === DASH && rpm === DASH) return DASH;
  if (percent === DASH) return rpm;
  if (rpm === DASH) return percent;
  return `${percent} · ${rpm}`;
}

function aggregateMode(rigs: Rig[]): string | null {
  const modes = new Set(
    rigs.map((rig) => rig.mode).filter((mode): mode is "solo" | "pplns" => mode !== null),
  );
  if (modes.size === 0) return null;
  if (modes.size === 1) return [...modes][0] ?? null;
  return "mixed";
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="pixel-num text-right text-xs text-ink">{value}</dd>
    </div>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="pixel-num mt-0.5 text-xs text-ink">{value}</dd>
    </div>
  );
}

function HardwareCard({ workerName, device, aggregate }: {
  workerName: string;
  device: RigDevice;
  aggregate: boolean;
}) {
  const kind = deviceKind(device);
  const Icon = kind === "gpu" ? MonitorIcon : CpuIcon;
  return (
    <article className="rounded-xl bg-[var(--surface-raised)] p-5" data-ascii="surface">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Icon size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium text-ink">
              {kind === "gpu" ? "GPU" : kind === "cpu" ? "CPU" : "Device"} ·{" "}
              <span className="pixel-num text-muted-foreground">{device.id}</span>
            </h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{text(device.model)}</p>
            {aggregate ? (
              <p className="mt-0.5 truncate text-[11px] text-faint">{workerName}</p>
            ) : null}
          </div>
        </div>
        <p className="pixel-num shrink-0 text-sm text-ink">
          {rate(Number(device.hashesPerSecond))}
        </p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3">
        <Reading label="utilization" value={decimal(device.utilizationPercent, 1, "%")} />
        <Reading label="temperature" value={decimal(device.temperatureC, 1, " °C")} />
        <Reading label="power" value={decimal(device.powerW, 1, " W")} />
        <Reading label="fan" value={fan(device)} />
        <Reading label="core clock" value={clock(device.coreClockMhz)} />
        <Reading label="memory clock" value={clock(device.memoryClockMhz)} />
        <Reading label="memory" value={memory(device)} />
        <Reading label="threads" value={count(device.threads)} />
      </dl>
    </article>
  );
}

type LogEvent = {
  at: string;
  title: string;
  detail: string | null;
  tone: "normal" | "error";
};

function rigEvents(rig: Rig): LogEvent[] {
  const events: LogEvent[] = [];
  const push = (at: string | null, title: string, detail: string | null = null, tone: "normal" | "error" = "normal") => {
    if (at !== null) events.push({ at, title, detail, tone });
  };
  push(rig.createdAt, `${rig.name} created`);
  push(rig.rotatedAt, `${rig.name} credential rotated`);
  push(rig.revokedAt, `${rig.name} revoked`);
  push(rig.lastSeenAt, `${rig.name} last contact`);
  const telemetry = rig.telemetry;
  if (telemetry) {
    push(
      telemetry.sampledAt,
      `${rig.name} telemetry ${telemetry.state ?? "sampled"}`,
      `epoch ${telemetry.epoch}${telemetry.jobId ? ` · job ${telemetry.jobId}` : ""}`,
    );
    if (telemetry.errorCode || telemetry.errorMessage) {
      push(
        telemetry.sampledAt,
        `${rig.name} error ${telemetry.errorCode ?? ""}`.trim(),
        telemetry.errorMessage,
        "error",
      );
    }
    if (telemetry.details) {
      const details = telemetry.details;
      const parts = [
        details.algorithm ? `algorithm ${details.algorithm}` : null,
        details.phase ? `phase ${details.phase}` : null,
        details.attempts !== null ? `${count(details.attempts)} attempts` : null,
        details.candidates !== null ? `${count(details.candidates)} candidates` : null,
        details.bestScore !== null ? `best ${details.bestScore}` : null,
        details.rttMs !== null ? `rtt ${decimal(details.rttMs, 1, " ms")}` : null,
      ].filter((part): part is string => part !== null);
      if (parts.length > 0) {
        push(telemetry.sampledAt, `${rig.name} mining details`, parts.join(" · "));
      }
    }
  }
  return events;
}

function creditEvents(credits: Credit[]): LogEvent[] {
  return credits.slice(0, 5).map((credit) => ({
    at: credit.createdAt,
    title: `credit confirmed · share ${credit.shareId.slice(0, 10)}`,
    detail: `epoch ${credit.workEpoch} · score ${credit.providerScore} · ${credit.evidence}`,
    tone: "normal" as const,
  }));
}

function buildLog(
  selection: WorkerSelection,
  rigs: Rig[],
  credits: Credit[],
  accountCreatedAt: string | null,
): LogEvent[] {
  const scoped = selection.rig ? [selection.rig] : rigs;
  const events = scoped.flatMap(rigEvents).concat(creditEvents(credits));
  if (accountCreatedAt) {
    events.push({ at: accountCreatedAt, title: "account created", detail: null, tone: "normal" });
  }
  return events
    .filter((event) => !Number.isNaN(Date.parse(event.at)))
    .sort((left, right) => right.at.localeCompare(left.at))
    .slice(0, 14);
}

export function DashboardView({
  selection,
  rigs,
  rigsError,
  stats,
  creditPage,
  accountCreatedAt,
  initialSample,
}: {
  selection: WorkerSelection;
  rigs: Rig[];
  rigsError: ApiFailure | null;
  stats: DashboardPoolStats | null;
  creditPage: CreditsPage | null;
  accountCreatedAt: string | null;
  initialSample: { at: number; rate: number } | null;
}) {
  const summary = summarize(selection, rigs);
  const telemetry = selection.rig?.telemetry ?? null;
  const details = detailsFor(selection, rigs);
  const devices = devicesFor(selection, rigs);
  const activeCount = rigs.filter((rig) => rig.revokedAt === null).length;
  const poolEpoch = stats?.epoch ?? null;
  const epoch = telemetry?.epoch ?? poolEpoch;
  const mode = selection.rig
    ? selection.rig.mode
    : aggregateMode(rigs.filter((rig) => rig.revokedAt === null));
  const state = summary.state;
  const creditEpoch = epochForCredits(selection, rigs, poolEpoch);
  const creditSummary = creditPage?.summary ?? null;
  const weight = formatInteger(creditSummary?.weight);
  const creditLine = creditSummary
    ? `${count(creditSummary.shares)} shares · ${weight === "not reported" ? DASH : weight} weight`
    : DASH;
  const network = stats?.network ?? null;
  const networkLine = network
    ? [
        `network ${text(network.status)}`,
        `tick ${count(network.tick)}`,
        `epoch ${count(network.epoch)}`,
        network.stale ? "stale" : null,
      ]
        .filter((part): part is string => part !== null)
        .join(" · ")
    : `pool epoch ${count(poolEpoch)} · phase ${text(details?.phase)}`;
  const logEvents = buildLog(selection, rigs, creditPage?.credits ?? [], accountCreatedAt);
  const workerLabel = selection.rig?.name ?? "All workers";

  return (
    <DashboardLiveProvider
      key={selection.rig?.id ?? "all"}
      workerId={selection.rig?.id ?? null}
      initialSample={initialSample}
    >
      <div className="pixel-page">
        <PixelPageHeader
          title="Miner"
          breadcrumb={[{ label: "Glyph Pool", href: "/dashboard" }, { label: "Miner" }]}
          meta={
            <>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{workerLabel}</span>
                <span aria-hidden="true">·</span>
                <span>mode {text(mode)}</span>
                <span aria-hidden="true">·</span>
                <span>algorithm {text(details?.algorithm)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  thresholds pool {text(details?.poolThreshold)} · network{" "}
                  {text(details?.networkThreshold)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{networkLine}</span>
              </span>
              <span className="mt-1.5 block font-mono text-[11px] text-faint">
                connection {text(state)} · epoch {count(epoch)} · job {text(telemetry?.jobId)}
              </span>
            </>
          }
          actions={
            <>
              <RefreshButton />
              <Button asChild variant="outline">
                <Link href="/rigs">
                  <ServerSquareIcon size={16} aria-hidden="true" />
                  Manage workers
                </Link>
              </Button>
            </>
          }
        />

        <nav aria-label="Select worker" className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            size="sm"
            variant={selection.aggregate ? "default" : "outline"}
          >
            <Link href="/dashboard?worker=all">All workers</Link>
          </Button>
          {rigs.map((rig) => (
            <Button
              key={rig.id}
              asChild
              size="sm"
              variant={!selection.aggregate && selection.rig?.id === rig.id ? "default" : "outline"}
            >
              <Link href={`/dashboard?worker=${encodeURIComponent(rig.id)}`}>
                {rig.name}
                {rig.revokedAt !== null ? " (revoked)" : ""}
              </Link>
            </Button>
          ))}
        </nav>

        {rigsError ? (
          <p className="pixel-inline-error" role="alert">
            Worker list unavailable: {rigsError.message}
          </p>
        ) : rigs.length === 0 ? (
          <p className="pixel-inline-note">
            No workers yet. Create one at{" "}
            <Link href="/rigs" className="pixel-link">
              Workers
            </Link>{" "}
            to populate telemetry.
          </p>
        ) : null}

        <HudPanel title="Summary" id="miner-summary">
          <dl className="grid gap-3 sm:grid-cols-2 sm:gap-x-10">
            <Fact
              label="worker"
              value={
                selection.rig
                  ? selection.rig.revokedAt !== null
                    ? "revoked"
                    : `active${state ? ` · ${state}` : ""}`
                  : `${count(activeCount)} active`
              }
            />
            <Fact label="last seen" value={stamp(summary.lastSeenAt)} />
            <Fact label="uptime" value={duration(details?.uptimeSeconds)} />
            <Fact label="hashrate" value={rate(summary.hashrate)} />
            <Fact label="attempts" value={count(details?.attempts)} />
            <Fact label="candidates" value={count(details?.candidates)} />
            <Fact label="best score" value={text(details?.bestScore)} />
            <Fact
              label="accepted / rejected"
              value={`${count(summary.accepted)} / ${count(summary.rejected)}`}
            />
            <Fact
              label="errors"
              value={summary.error ? text(summary.error) : DASH}
            />
          </dl>
          {summary.errorDetail ? (
            <p className="mt-4 text-xs text-muted-foreground">{summary.errorDetail}</p>
          ) : null}
        </HudPanel>

        <HudPanel title="Hashrate" id="miner-hashrate">
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <HashrateGraph />
            <div>
              <h3 className="text-sm font-medium text-ink">CPU / GPU breakdown</h3>
              {devices.length === 0 ? (
                <p className="mt-3 pixel-inline-note">
                  Per-device hashrate was not reported. The reported total is shown without a
                  fabricated split.
                </p>
              ) : (
                <dl className="mt-3 grid gap-2.5">
                  {devices.map(({ workerName, device }, index) => {
                    const kind = deviceKind(device);
                    return (
                      <div
                        key={`${workerName}-${device.id}-${index}`}
                        className="flex items-baseline justify-between gap-4"
                      >
                        <dt className="min-w-0 truncate text-xs text-muted-foreground">
                          <span className="pixel-num text-ink">{device.id}</span>
                          {kind ? ` · ${kind.toUpperCase()}` : ""}
                          {selection.aggregate ? ` · ${workerName}` : ""}
                        </dt>
                        <dd className="pixel-num shrink-0 text-xs text-ink">
                          {rate(Number(device.hashesPerSecond))}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <span className="text-xs text-muted-foreground">total</span>
                <span className="pixel-num text-sm text-ink">{rate(summary.hashrate)}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <span className="text-xs text-muted-foreground">source</span>
                <span className="pixel-num max-w-[70%] truncate text-right text-xs text-ink">
                  {text(details?.endpoint)}
                </span>
              </div>
            </div>
          </div>
        </HudPanel>

        <HudPanel title="Shares" id="miner-shares">
          <dl className="grid gap-3 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4">
            <Fact label="submitted" value={count(summary.submitted)} />
            <Fact label="inflight" value={count(details?.shares?.inflight)} />
            <Fact label="queued" value={count(details?.shares?.queued)} />
            <Fact label="accepted" value={count(summary.accepted)} />
            <Fact label="rejected" value={count(summary.rejected)} />
            <Fact label="stale" value={count(details?.shares?.stale)} />
            <Fact label="duplicates" value={count(details?.shares?.duplicates)} />
            <Fact label="provider pending" value={count(details?.shares?.providerPending)} />
          </dl>
        </HudPanel>

        <HudPanel title="Pool" id="miner-pool">
          <dl className="grid gap-3 sm:grid-cols-2 sm:gap-x-10">
            <Fact label="endpoint" value={text(details?.endpoint)} />
            <Fact
              label="worker"
              value={
                selection.rig
                  ? `${selection.rig.name} · ${selection.rig.tokenPrefix}…`
                  : "all workers"
              }
            />
            <Fact
              label="epoch progress"
              value={`worker ${count(telemetry?.epoch)} · pool ${count(poolEpoch)} · phase ${text(details?.phase)}`}
            />
            <Fact
              label="job / deadline"
              value={`job ${text(telemetry?.jobId)} · deadline ${instant(details?.jobDeadline)}`}
            />
            <Fact
              label="difficulty"
              value={`pool ${text(details?.poolThreshold)} · network ${text(details?.networkThreshold)}`}
            />
            <Fact label="RTT" value={decimal(details?.rttMs, 1, " ms")} />
            <Fact
              label={`credits${creditEpoch === null ? "" : ` · epoch ${creditEpoch}`}`}
              value={creditLine}
            />
            <Fact
              label="pool"
              value={
                stats
                  ? `${text(stats.version)} · ${text(stats.environment)} · ${text(stats.status)}`
                  : DASH
              }
            />
          </dl>
        </HudPanel>

        <HudPanel title="Hardware" id="miner-hardware">
          {devices.length === 0 ? (
            <p className="pixel-inline-note">
              No device readings were reported. Hardware cards appear only for devices present in
              worker telemetry.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {devices.map(({ workerName, device }, index) => (
                <HardwareCard
                  key={`${workerName}-${device.id}-${index}`}
                  workerName={workerName}
                  device={device}
                  aggregate={selection.aggregate}
                />
              ))}
            </div>
          )}
        </HudPanel>

        <HudPanel title="Performance" id="miner-performance">
          <PerformancePanel />
        </HudPanel>

        <HudPanel title="Log" id="miner-log">
          {logEvents.length === 0 ? (
            <p className="pixel-inline-note">No worker or account events are available.</p>
          ) : (
            <ol className="grid gap-2.5">
              {logEvents.map((event, index) => (
                <li
                  key={`${event.at}-${index}`}
                  className="grid gap-x-4 gap-y-1 sm:grid-cols-[10.5rem_minmax(0,1fr)]"
                >
                  <span className="pixel-num text-[11px] text-faint">{stamp(event.at)}</span>
                  <span className="min-w-0 text-xs text-muted-foreground">
                    <span className={event.tone === "error" ? "text-destructive" : "text-ink"}>
                      {event.tone === "error" ? (
                        <DangerTriangleIcon
                          size={12}
                          className="mr-1.5 inline align-[-1px]"
                          aria-hidden="true"
                        />
                      ) : null}
                      {event.title}
                    </span>
                    {event.detail ? (
                      <span className="pixel-num ml-2 text-[11px] text-faint">{event.detail}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-xs text-faint">
            Built from timestamps returned by the worker and ledger APIs; no client-side events.
          </p>
        </HudPanel>
      </div>
    </DashboardLiveProvider>
  );
}
