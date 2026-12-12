import Link from "next/link";
import {
  CpuIcon,
  DangerTriangleIcon,
  MonitorIcon,
  ServerSquareIcon,
} from "@solar-icons/react/outline";

import { HudPanel, PixelPageHeader, StatusBadge } from "@/components/app/hud";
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
  type DashboardDevice,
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

function sum(values: (number | null)[]): number | null {
  let total: number | null = null;
  for (const value of values) {
    if (value === null || !Number.isFinite(value)) continue;
    total = (total ?? 0) + value;
  }
  return total;
}

function aggregateMode(rigs: Rig[]): string | null {
  const modes = new Set(
    rigs.map((rig) => rig.mode).filter((mode): mode is "solo" | "pplns" => mode !== null),
  );
  if (modes.size === 0) return null;
  if (modes.size === 1) return [...modes][0] ?? null;
  return "mixed";
}

/** One `label · value` row inside a dense panel; keeps long values on one line. */
function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-[2px]">
      <dt className="shrink-0 text-[11px] text-muted-foreground">{label}</dt>
      <dd className="pixel-num min-w-0 truncate text-right text-xs text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}

const TH = "whitespace-nowrap px-2 py-1.5 text-right font-medium";
const TD = "pixel-num whitespace-nowrap px-2 py-1.5 text-right text-xs text-ink-soft";
const TR = "border-b border-[var(--line-soft)]";

function DeviceTable({
  rows,
  kind,
  aggregate,
}: {
  rows: DashboardDevice[];
  kind: "cpu" | "gpu" | "other";
  aggregate: boolean;
}) {
  const label = kind === "other" ? "other" : kind;
  if (rows.length === 0) {
    return <p className="pixel-inline-note">No {label} device readings were reported.</p>;
  }
  const total = sum(
    rows.map(({ device }) => {
      const parsed = Number(device.hashesPerSecond);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
    }),
  );
  const power = sum(rows.map(({ device }) => device.powerW));
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--line-soft)] text-[11px] text-muted-foreground">
              <th scope="col" className="py-1.5 pl-0 pr-3 text-left font-medium">
                # / model
              </th>
              <th scope="col" className={TH}>
                hashrate
              </th>
              <th scope="col" className={TH}>
                util
              </th>
              <th scope="col" className={TH}>
                temp
              </th>
              <th scope="col" className={TH}>
                power
              </th>
              {kind === "gpu" ? (
                <>
                  <th scope="col" className={TH}>
                    core
                  </th>
                  <th scope="col" className={TH}>
                    mem clock
                  </th>
                  <th scope="col" className={TH}>
                    memory
                  </th>
                </>
              ) : null}
              {kind === "cpu" ? (
                <th scope="col" className={TH}>
                  threads
                </th>
              ) : null}
              <th scope="col" className="py-1.5 pl-2 pr-0 text-right font-medium">
                fan
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ workerName, device }, index) => (
              <tr key={`${workerName}-${device.id}-${index}`} className={TR}>
                <td className="max-w-[17rem] py-1.5 pl-0 pr-3">
                  <span className="pixel-num text-xs text-ink">{device.id}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {text(device.model)}
                    {aggregate ? ` · ${workerName}` : ""}
                  </span>
                </td>
                <td className={TD}>{rate(Number(device.hashesPerSecond))}</td>
                <td className={TD}>{decimal(device.utilizationPercent, 1, "%")}</td>
                <td className={TD}>{decimal(device.temperatureC, 1, " °C")}</td>
                <td className={TD}>{decimal(device.powerW, 1, " W")}</td>
                {kind === "gpu" ? (
                  <>
                    <td className={TD}>{clock(device.coreClockMhz)}</td>
                    <td className={TD}>{clock(device.memoryClockMhz)}</td>
                    <td className={TD}>{memory(device)}</td>
                  </>
                ) : null}
                {kind === "cpu" ? <td className={TD}>{count(device.threads)}</td> : null}
                <td className="pixel-num whitespace-nowrap py-1.5 pl-2 pr-0 text-right text-xs text-ink-soft">
                  {fan(device)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
        <span>
          total hashrate <span className="pixel-num text-ink">{rate(total)}</span>
        </span>
        <span>
          total power <span className="pixel-num text-ink">{decimal(power, 1, " W")}</span>
        </span>
        <span>
          devices <span className="pixel-num text-ink">{rows.length}</span>
        </span>
      </p>
    </div>
  );
}

function UtilizationPanel({
  devices,
  aggregate,
}: {
  devices: DashboardDevice[];
  aggregate: boolean;
}) {
  if (devices.length === 0) {
    return <p className="pixel-inline-note">No utilization readings were reported.</p>;
  }
  return (
    <div className="grid gap-1.5">
      {devices.map(({ workerName, device }, index) => {
        const utilization = device.utilizationPercent;
        const width =
          utilization === null || !Number.isFinite(utilization)
            ? 0
            : Math.max(0, Math.min(100, utilization));
        return (
          <div key={`${workerName}-${device.id}-${index}`} className="flex items-center gap-3">
            <span
              className="pixel-num w-24 shrink-0 truncate text-[11px] text-muted-foreground"
              title={aggregate ? `${workerName} · ${device.id}` : device.id}
            >
              {device.id}
              {aggregate ? ` · ${workerName}` : ""}
            </span>
            <span
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-white/[0.08]"
              aria-hidden="true"
            >
              {utilization === null ? null : (
                <span className="block h-full bg-white/40" style={{ width: `${width}%` }} />
              )}
            </span>
            <span className="pixel-num w-14 shrink-0 text-right text-xs text-ink">
              {decimal(utilization, 1, "%")}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PowerPanel({
  devices,
  hashrate,
}: {
  devices: DashboardDevice[];
  hashrate: number | null;
}) {
  const total = sum(devices.map(({ device }) => device.powerW));
  const efficiency =
    hashrate !== null && total !== null && total > 0 ? hashrate / total : null;
  return (
    <div>
      <dl className="grid gap-0.5">
        <Kv label="total power" value={decimal(total, 1, " W")} />
        <Kv
          label="efficiency"
          value={efficiency === null ? DASH : `${formatHashrate(String(efficiency))}/W`}
        />
      </dl>
      {devices.length === 0 ? (
        <p className="mt-2 pixel-inline-note">No per-device power readings were reported.</p>
      ) : (
        <dl className="mt-2 grid gap-0.5 border-t border-[var(--line-soft)] pt-2">
          {devices.map(({ workerName, device }, index) => (
            <div
              key={`${workerName}-${device.id}-${index}`}
              className="flex items-baseline justify-between gap-4 py-[2px]"
            >
              <dt className="min-w-0 truncate text-[11px] text-muted-foreground">
                {device.id}
                {device.model ? ` · ${device.model}` : ""}
              </dt>
              <dd className="pixel-num shrink-0 text-right text-xs text-ink-soft">
                {decimal(device.powerW, 1, " W")} · {decimal(device.temperatureC, 1, " °C")}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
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

const CONTROLS = [
  { href: "#miner-summary", label: "Summary", hint: "jump" },
  { href: "#miner-hardware", label: "Hardware", hint: "jump" },
  { href: "#miner-log", label: "Log", hint: "jump" },
  { href: "/rigs", label: "Workers", hint: "manage" },
  { href: "/payouts", label: "Payouts", hint: "ledger" },
  { href: "/settings", label: "Settings", hint: "account" },
] as const;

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
  const logEvents = buildLog(selection, rigs, creditPage?.credits ?? [], accountCreatedAt);
  const workerLabel = selection.rig?.name ?? "All workers";
  const cpuDevices = devices.filter(({ device }) => deviceKind(device) === "cpu");
  const gpuDevices = devices.filter(({ device }) => deviceKind(device) === "gpu");
  const otherDevices = devices.filter(({ device }) => deviceKind(device) === null);
  const settled = (summary.accepted ?? 0) + (summary.rejected ?? 0);
  const rejectRate =
    summary.rejected !== null && settled > 0
      ? `${((summary.rejected / settled) * 100).toFixed(2)}%`
      : DASH;

  return (
    <DashboardLiveProvider
      key={selection.rig?.id ?? "all"}
      workerId={selection.rig?.id ?? null}
      initialSample={initialSample}
    >
      <div className="pixel-page" style={{ gap: "0.75rem" }}>
        <PixelPageHeader
          title="Miner"
          meta={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <StatusBadge
                tone={state === "running" ? "ok" : state === "error" ? "bad" : "idle"}
              >
                {text(state)}
              </StatusBadge>
              <span>worker {workerLabel}</span>
              <span aria-hidden="true">·</span>
              <span>mode {text(mode)}</span>
              <span aria-hidden="true">·</span>
              <span>algorithm {text(details?.algorithm)}</span>
              <span aria-hidden="true">·</span>
              <span>epoch {count(epoch)}</span>
            </span>
          }
          actions={
            <>
              <RefreshButton />
              <Button asChild variant="outline" size="sm">
                <Link href="/rigs">
                  <ServerSquareIcon size={16} aria-hidden="true" />
                  Manage workers
                </Link>
              </Button>
            </>
          }
        />

        <nav
          aria-label="Select worker"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          <span className="mr-1 shrink-0 text-[11px] text-faint">worker</span>
          <Button
            asChild
            size="sm"
            variant={selection.aggregate ? "default" : "outline"}
            className="shrink-0"
          >
            <Link href="/dashboard?worker=all" aria-current={selection.aggregate ? "page" : undefined}>
              All workers
            </Link>
          </Button>
          {rigs.map((rig) => {
            const active = !selection.aggregate && selection.rig?.id === rig.id;
            return (
              <Button
                key={rig.id}
                asChild
                size="sm"
                variant={active ? "default" : "outline"}
                className="shrink-0"
              >
                <Link
                  href={`/dashboard?worker=${encodeURIComponent(rig.id)}`}
                  aria-current={active ? "page" : undefined}
                >
                  {rig.name}
                  {rig.revokedAt !== null ? " (revoked)" : ""}
                </Link>
              </Button>
            );
          })}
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

        <HudPanel title="Network" id="miner-network" action={<span className="pixel-num text-[11px] text-faint">generated {stamp(stats?.generatedAt)}</span>}>
          <dl className="grid gap-x-8 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-4">
            <Kv label="pool status" value={text(stats?.status)} />
            <Kv label="version" value={text(stats?.version)} />
            <Kv label="environment" value={text(stats?.environment)} />
            <Kv label="pool epoch" value={count(poolEpoch)} />
            <Kv label="network status" value={text(network?.status)} />
            <Kv label="tick" value={count(network?.tick)} />
            <Kv label="network epoch" value={count(network?.epoch)} />
            <Kv
              label="stale"
              value={network?.stale === null || network?.stale === undefined
                ? DASH
                : network.stale
                  ? "yes"
                  : "no"}
            />
            <Kv label="as of" value={stamp(network?.asOf)} />
          </dl>
        </HudPanel>

        <HudPanel
          title="Projected epoch revenue"
          id="miner-projected-revenue"
          action={<span className="pixel-num text-[11px] text-faint">{text(stats?.revenue?.formula)}</span>}
        >
          <dl className="grid gap-x-8 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-4">
            <Kv label="epoch" value={count(stats?.revenue?.epoch)} />
            <Kv label="qualified seats" value={count(stats?.revenue?.qualifiedSeats)} />
            <Kv label="gross" value={`${formatInteger(stats?.revenue?.gross)} QU`} />
            <Kv label="treasury fee" value={`${formatInteger(stats?.revenue?.fee)} QU`} />
            <Kv label="net" value={`${formatInteger(stats?.revenue?.net)} QU`} />
          </dl>
        </HudPanel>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[3fr_5fr_2fr_3fr]">
          <HudPanel title="Summary" id="miner-summary" className="xl:col-span-1">
            <dl className="grid gap-0.5">
              <Kv label="hashrate" value={rate(summary.hashrate)} />
              <Kv
                label="accepted / rejected"
                value={`${count(summary.accepted)} / ${count(summary.rejected)}`}
              />
              <Kv label="reject rate" value={rejectRate} />
              <Kv label="power" value={decimal(sum(devices.map(({ device }) => device.powerW)), 1, " W")} />
              <Kv label="uptime" value={duration(details?.uptimeSeconds)} />
              <Kv label="last seen" value={stamp(summary.lastSeenAt)} />
              <Kv label="job attempts" value={count(details?.attempts)} />
              <Kv label="job candidates" value={count(details?.candidates)} />
              <Kv label="job best" value={text(details?.bestScore)} />
              <Kv label="errors" value={summary.error ? text(summary.error) : DASH} />
            </dl>
            {summary.errorDetail ? (
              <p className="mt-2 text-[11px] text-muted-foreground">{summary.errorDetail}</p>
            ) : null}
          </HudPanel>

          <HudPanel title="Hashrate · live, 30 min" id="miner-hashrate" className="md:col-span-2 xl:col-span-1">
            <HashrateGraph />
          </HudPanel>

          <HudPanel title="Shares" id="miner-shares">
            <dl className="grid gap-0.5">
              <Kv label="submitted" value={count(summary.submitted)} />
              <Kv label="inflight" value={count(details?.shares?.inflight)} />
              <Kv label="queued" value={count(details?.shares?.queued)} />
              <Kv label="accepted" value={count(summary.accepted)} />
              <Kv label="rejected" value={count(summary.rejected)} />
              <Kv label="stale" value={count(details?.shares?.stale)} />
              <Kv label="duplicates" value={count(details?.shares?.duplicates)} />
              <Kv label="provider pending" value={count(details?.shares?.providerPending)} />
            </dl>
          </HudPanel>

          <HudPanel title="Pool" id="miner-pool">
            <dl className="grid gap-0.5">
              <Kv label="endpoint" value={text(details?.endpoint)} />
              <Kv
                label="worker"
                value={
                  selection.rig
                    ? `${selection.rig.name} · ${selection.rig.tokenPrefix}…`
                    : "all workers"
                }
              />
              <Kv
                label="epoch progress"
                value={`worker ${count(telemetry?.epoch)} · pool ${count(poolEpoch)}`}
              />
              <Kv
                label="job / deadline"
                value={`${text(telemetry?.jobId)} · ${instant(details?.jobDeadline)}`}
              />
              <Kv
                label="difficulty"
                value={`pool ${text(details?.poolThreshold)} · net ${text(details?.networkThreshold)}`}
              />
              <Kv label="rtt" value={decimal(details?.rttMs, 1, " ms")} />
              <Kv
                label={`credits${creditEpoch === null ? "" : ` · epoch ${creditEpoch}`}`}
                value={creditLine}
              />
            </dl>
          </HudPanel>
        </div>

        <div id="miner-hardware" className="grid gap-3 xl:grid-cols-2">
          <HudPanel
            title={
              <span className="inline-flex items-center gap-2">
                <CpuIcon size={14} className="text-muted-foreground" aria-hidden="true" />
                CPU
              </span>
            }
            id="miner-cpu"
          >
            <DeviceTable rows={cpuDevices} kind="cpu" aggregate={selection.aggregate} />
          </HudPanel>

          <HudPanel
            title={
              <span className="inline-flex items-center gap-2">
                <MonitorIcon size={14} className="text-muted-foreground" aria-hidden="true" />
                GPU
              </span>
            }
            id="miner-gpu"
          >
            <DeviceTable rows={gpuDevices} kind="gpu" aggregate={selection.aggregate} />
          </HudPanel>

          {otherDevices.length > 0 ? (
            <HudPanel title="Other devices" id="miner-other" className="xl:col-span-2">
              <DeviceTable rows={otherDevices} kind="other" aggregate={selection.aggregate} />
            </HudPanel>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[5fr_5fr_4fr]">
          <HudPanel title="Performance" id="miner-performance">
            <PerformancePanel />
          </HudPanel>

          <HudPanel title="Utilization" id="miner-utilization">
            <UtilizationPanel devices={devices} aggregate={selection.aggregate} />
          </HudPanel>

          <HudPanel title="Power & thermals" id="miner-power" className="md:col-span-2 xl:col-span-1">
            <PowerPanel devices={devices} hashrate={summary.hashrate} />
          </HudPanel>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[6fr_3fr_3fr]">
          <HudPanel title="Log" id="miner-log" className="md:col-span-2 xl:col-span-1">
            {logEvents.length === 0 ? (
              <p className="pixel-inline-note">No worker or account events are available.</p>
            ) : (
              <ol className="grid gap-1.5">
                {logEvents.map((event, index) => (
                  <li
                    key={`${event.at}-${index}`}
                    className="grid gap-x-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]"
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
                        <span className="ml-2 break-words font-mono text-[11px] text-faint">{event.detail}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-3 text-[11px] text-faint">
              Built from timestamps returned by the worker and ledger APIs; no client-side events.
            </p>
          </HudPanel>

          <HudPanel title="Controls" id="miner-controls">
            <nav aria-label="Dashboard controls" className="grid gap-0.5">
              {CONTROLS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-baseline justify-between gap-3 rounded px-1 py-1 text-xs text-ink-soft transition-colors hover:bg-white/[0.04] hover:text-ink"
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] text-faint">{item.hint}</span>
                </Link>
              ))}
            </nav>
            <p className="mt-2 border-t border-[var(--line-soft)] pt-2 text-[11px] text-faint">
              Manage workers, payouts, and account settings from their own surfaces.
            </p>
          </HudPanel>

          <HudPanel title="Config" id="miner-config">
            <dl className="grid gap-0.5">
              <Kv label="mode" value={text(mode)} />
              <Kv label="algorithm" value={text(details?.algorithm)} />
              <Kv label="phase" value={text(details?.phase)} />
              <Kv label="backend" value={telemetry?.backend ? text(telemetry.backend) : DASH} />
              <Kv label="endpoint" value={text(details?.endpoint)} />
              <Kv label="worker" value={workerLabel} />
              <Kv label="pool threshold" value={text(details?.poolThreshold)} />
              <Kv label="network threshold" value={text(details?.networkThreshold)} />
              <Kv label="credits epoch" value={count(creditEpoch)} />
            </dl>
          </HudPanel>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--line-soft)] pt-2 font-mono text-[11px] text-faint">
          <span>
            connection <span className="text-ink-soft">{text(state)}</span>
          </span>
          <span>
            epoch <span className="text-ink-soft">{count(epoch)}</span>
          </span>
          <span>
            hashrate <span className="text-ink-soft">{rate(summary.hashrate)}</span>
          </span>
          <span>
            A/R{" "}
            <span className="text-ink-soft">
              {count(summary.accepted)}/{count(summary.rejected)}
            </span>
          </span>
          <span>
            workers <span className="text-ink-soft">{count(activeCount)}</span>
          </span>
          <span className="ml-auto">
            pool {text(stats?.version)} · {text(stats?.environment)}
          </span>
        </div>
      </div>
    </DashboardLiveProvider>
  );
}
