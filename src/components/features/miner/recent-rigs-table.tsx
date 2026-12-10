"use client";

import { WorkerIdenticon } from "@/components/app/rig-identicon";
import { DataTable, columnHelper } from "@/components/data-table";

import { formatHashrate, formatTimestamp } from "./format";
import { RigStateBadge } from "./rig-state-badge";
import type { Rig } from "./types";

const helper = columnHelper<Rig>();

const columns = [
  helper.display({
    id: "name",
    header: "Name",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <WorkerIdenticon rigId={row.original.id} name={row.original.name} size={22} />
        <span className="truncate font-medium text-foreground">{row.original.name}</span>
      </span>
    ),
  }),
  helper.display({
    id: "prefix",
    header: "Worker ID",
    cell: ({ row }) => (
      <span className="pixel-num text-muted-foreground">{row.original.tokenPrefix}…</span>
    ),
  }),
  helper.display({
    id: "state",
    header: "State",
    cell: ({ row }) => <RigStateBadge rig={row.original} />,
  }),
  helper.display({
    id: "hashrate",
    header: "Hashrate",
    cell: ({ row }) => (
      <span className="pixel-num">
        {formatHashrate(row.original.telemetry?.hashesPerSecond)}
      </span>
    ),
  }),
  helper.display({
    id: "contact",
    header: "Last contact",
    cell: ({ row }) => (
      <span className="pixel-num">
        {row.original.lastSeenAt ? formatTimestamp(row.original.lastSeenAt) : "Never"}
      </span>
    ),
  }),
];

export function RecentWorkersTable({ rigs }: { rigs: Rig[] }) {
  return (
    <DataTable
      data={rigs.slice(0, 6)}
      columns={columns}
      label="Recent workers on this account"
      empty={<p>No workers.</p>}
    />
  );
}
