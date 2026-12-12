"use client";

import { HudPanel, PixelPageHeader, StatusBadge } from "@/components/app/hud";
import { DataTable, columnHelper } from "@/components/data-table";
import { formatTimestamp } from "@/components/features/miner/format";
import { shortValue } from "@/components/features/ledger/format";
import { formatCount } from "./overview";

import type { MiningCandidate, MiningIdentity, MiningOverview } from "./mining";
import { OpsSectionNav } from "./ops-section-nav";

const identityHelper = columnHelper<MiningIdentity>();
const candidateHelper = columnHelper<MiningCandidate>();

const identityColumns = [
  identityHelper.display({
    id: "identity",
    header: "Identity",
    meta: { sortValue: (row: MiningIdentity) => row.identity },
    cell: ({ row }) => (
      <span className="pixel-num text-foreground" title={row.original.identity}>
        {shortValue(row.original.identity, 12)}
      </span>
    ),
  }),
  identityHelper.display({
    id: "epoch",
    header: () => <span className="block text-right">Epoch</span>,
    meta: { sortValue: (row: MiningIdentity) => row.epoch },
    cell: ({ row }) => <span className="pixel-num block text-right">{row.original.epoch}</span>,
  }),
  identityHelper.display({
    id: "rig",
    header: "Worker",
    meta: { sortValue: (row: MiningIdentity) => row.rigId ?? "" },
    cell: ({ row }) => (
      <span className="pixel-num">{row.original.rigId ? shortValue(row.original.rigId, 8) : "—"}</span>
    ),
  }),
  identityHelper.display({
    id: "jobs",
    header: () => <span className="block text-right">Jobs</span>,
    meta: { sortValue: (row: MiningIdentity) => row.jobs },
    cell: ({ row }) => <span className="pixel-num block text-right">{formatCount(row.original.jobs)}</span>,
  }),
  identityHelper.display({
    id: "shares",
    header: () => <span className="block text-right">Candidates</span>,
    meta: { sortValue: (row: MiningIdentity) => row.shares },
    cell: ({ row }) => <span className="pixel-num block text-right">{formatCount(row.original.shares)}</span>,
  }),
  identityHelper.display({
    id: "provider",
    header: "Provider",
    meta: { sortValue: (row: MiningIdentity) => `${row.providerQualified}:${row.live}` },
    cell: ({ row }) => (
      <StatusBadge tone={row.original.providerQualified ? "ok" : row.original.live ? "idle" : "warn"}>
        {row.original.providerQualified ? "qualified" : row.original.live ? "live" : "off"}
      </StatusBadge>
    ),
  }),
  identityHelper.display({
    id: "node",
    header: "Node",
    meta: { sortValue: (row: MiningIdentity) => row.node ?? "" },
    cell: ({ row }) => <span className="pixel-num">{row.original.node ?? "—"}</span>,
  }),
  identityHelper.display({
    id: "lanes",
    header: "Lanes",
    meta: { sortValue: (row: MiningIdentity) => row.lanes.length },
    cell: ({ row }) => {
      const lanes = row.original.lanes;
      if (lanes.length === 0) {
        return <span className="pixel-num text-muted-foreground">—</span>;
      }
      return (
        <span className="flex flex-col gap-0.5">
          {lanes.map((lane) => (
            <span
              key={`${lane.rigId}:${lane.lane}`}
              className="pixel-num text-[11px] text-muted-foreground"
              title={`${lane.rigId} · ${lane.jobId}`}
            >
              L{lane.lane} · {shortValue(lane.rigId, 4)} · {shortValue(lane.jobId, 6)}
            </span>
          ))}
        </span>
      );
    },
  }),
  identityHelper.display({
    id: "score",
    header: () => <span className="block text-right">Score range</span>,
    meta: { sortValue: (row: MiningIdentity) => Number(row.minScore ?? 0) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">
        {row.original.minScore ?? "—"}–{row.original.maxScore ?? "—"}
      </span>
    ),
  }),
];

const candidateColumns = [
  candidateHelper.display({
    id: "share",
    header: "Share ID",
    meta: { sortValue: (row: MiningCandidate) => row.shareId },
    cell: ({ row }) => (
      <span className="pixel-num text-foreground" title={row.original.shareId}>
        {shortValue(row.original.shareId, 10)}
      </span>
    ),
  }),
  candidateHelper.display({
    id: "identity",
    header: "Identity",
    meta: { sortValue: (row: MiningCandidate) => row.identity ?? "" },
    cell: ({ row }) => (
      <span className="pixel-num">{row.original.identity ? shortValue(row.original.identity, 10) : "—"}</span>
    ),
  }),
  candidateHelper.display({
    id: "status",
    header: "Status",
    meta: { sortValue: (row: MiningCandidate) => row.providerState ?? row.status },
    cell: ({ row }) => <StatusBadge tone={row.original.status === "accepted" ? "ok" : "idle"}>{row.original.providerState ?? row.original.status}</StatusBadge>,
  }),
  candidateHelper.display({
    id: "score",
    header: () => <span className="block text-right">Score</span>,
    meta: { sortValue: (row: MiningCandidate) => Number(row.score ?? 0) },
    cell: ({ row }) => <span className="pixel-num block text-right">{row.original.score ?? "—"}</span>,
  }),
  candidateHelper.display({
    id: "provider",
    header: () => <span className="block text-right">Provider</span>,
    meta: { sortValue: (row: MiningCandidate) => Number(row.providerScore ?? 0) },
    cell: ({ row }) => <span className="pixel-num block text-right">{row.original.providerScore ?? "—"}</span>,
  }),
  candidateHelper.display({
    id: "received",
    header: "Received",
    meta: { sortValue: (row: MiningCandidate) => row.receivedAt },
    cell: ({ row }) => <span className="pixel-num">{formatTimestamp(row.original.receivedAt)}</span>,
  }),
];

function Stat({ label, value, context }: { label: string; value: string; context: string }) {
  return (
    <article className="pixel-stat-card">
      <span className="pixel-stat-label">{label}</span>
      <span className="pixel-stat-value">{value}</span>
      <span className="pixel-stat-context">{context}</span>
    </article>
  );
}

export function OpsMiningView({
  section,
  data,
}: {
  section: "identities" | "candidates" | "progress" | "scores";
  data: MiningOverview;
}) {
  const acceptedPct =
    data.progress.shares === 0 ? 0 : Math.round((data.progress.accepted / data.progress.shares) * 100);

  return (
    <div className="pixel-page">
      <PixelPageHeader title="Operations" actions={<OpsSectionNav active={`/ops/${section}`} />} />
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Epoch</span>
        <span className="pixel-num text-foreground">{data.epoch}</span>
        <span className="text-xs text-faint">Generated {formatTimestamp(data.generatedAt)}</span>
      </div>

      <section aria-label="Mining summary" className="pixel-stat-grid">
        <Stat label="Qualified IDs" value={formatCount(data.progress.qualifiedIdentities)} context={`${formatCount(data.identities.length)} identities`} />
        <Stat label="Candidates" value={formatCount(data.progress.shares)} context={`${formatCount(data.progress.jobs)} jobs`} />
        <Stat label="Accepted" value={`${acceptedPct}%`} context={`${formatCount(data.progress.accepted)} shares`} />
        <Stat label="Score" value={data.scores.average ?? "—"} context={`min ${data.scores.min ?? "—"} · max ${data.scores.max ?? "—"}`} />
      </section>

      {section === "identities" ? (
        <HudPanel title="Qualified identities" id="ops-identities">
          <DataTable data={data.identities} columns={identityColumns} label="Qualified identities" sortable pageSize={12} />
        </HudPanel>
      ) : section === "candidates" ? (
        <HudPanel title="Candidates" id="ops-candidates">
          <DataTable data={data.candidates} columns={candidateColumns} label="Candidate shares" sortable pageSize={12} />
        </HudPanel>
      ) : section === "progress" ? (
        <HudPanel title="Epoch progress" id="ops-progress">
          <div className="space-y-8">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Accepted candidates</span>
                <span className="pixel-num text-foreground">{acceptedPct}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${acceptedPct}%` }} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Pending" value={formatCount(data.progress.pending)} context="not final" />
              <Stat label="Rejected" value={formatCount(data.progress.rejected)} context="final" />
              <Stat label="Blocked" value={formatCount(data.progress.blocked)} context="needs operator" />
            </div>
          </div>
        </HudPanel>
      ) : (
        <HudPanel title="Scores" id="ops-scores">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Best score" value={data.scores.min ?? "—"} context="lower is better" />
            <Stat label="Average" value={data.scores.average ?? "—"} context="across candidates" />
            <Stat label="Worst score" value={data.scores.max ?? "—"} context="review threshold" />
          </div>
          <div className="mt-8">
            <DataTable data={data.identities} columns={identityColumns} label="Identity scores" sortable pageSize={12} />
          </div>
        </HudPanel>
      )}
    </div>
  );
}
