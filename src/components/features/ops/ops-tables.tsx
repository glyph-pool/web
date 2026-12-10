"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import {
  CheckCircleIcon,
  ClockCircleIcon,
  CloseCircleIcon,
  ListCheckIcon,
  ShieldCheckIcon,
  TrashBinMinimalisticIcon,
  WalletIcon,
} from "@solar-icons/react/outline";

import { BulkActionBar } from "@/components/app/bulk-action-bar";
import { HudToolbar } from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
import { RowActionMenu, type RowAction } from "@/components/app/row-action-menu";
import { DataTable, columnHelper } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { formatInteger, formatQu, shortValue } from "@/components/features/ledger/format";
import type {
  Allocation,
  AuditEvent,
  IntegrityReport,
  Payout,
  Settlement,
} from "@/components/features/ledger/types";
import { PayoutStatusBadge } from "@/components/features/ledger/payout-status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconSelect } from "@/components/ui/icon-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { formatTimestamp } from "../miner/format";
import { parsePayoutResponse } from "../ledger/parsers";
import { poolMutation } from "../miner/api-client";
import { formatUtc, type OpsRecentUser } from "./overview";

const recentHelper = columnHelper<OpsRecentUser>();
const integrityHelper = columnHelper<IntegrityReport["unbalanced"][number]>();
const settlementHelper = columnHelper<Settlement>();
const allocationHelper = columnHelper<Allocation>();
const payoutHelper = columnHelper<Payout>();
const auditHelper = columnHelper<AuditEvent>();

const recentColumns = [
  recentHelper.display({
    id: "username",
    header: "Username",
    meta: { sortValue: (row: OpsRecentUser) => row.username ?? "" },
    cell: ({ row }) => row.original.username ?? "Not reported",
  }),
  recentHelper.display({
    id: "role",
    header: "Role",
    meta: { sortValue: (row: OpsRecentUser) => row.role ?? "" },
    cell: ({ row }) => row.original.role ?? "Not reported",
  }),
  recentHelper.display({
    id: "createdAt",
    header: "Joined",
    meta: { sortValue: (row: OpsRecentUser) => row.createdAt ?? "" },
    cell: ({ row }) => <span className="pixel-num">{formatUtc(row.original.createdAt)}</span>,
  }),
  recentHelper.display({
    id: "banned",
    header: "Banned",
    meta: { sortValue: (row: OpsRecentUser) => row.banned === null ? -1 : row.banned ? 1 : 0 },
    cell: ({ row }) =>
      row.original.banned === null ? "—" : row.original.banned ? "Yes" : "No",
  }),
];

const integrityColumns = [
  integrityHelper.display({
    id: "txn",
    header: "Transaction",
    meta: { sortValue: (row: IntegrityReport["unbalanced"][number]) => row.txnId },
    cell: ({ row }) => <span className="pixel-num">{row.original.txnId}</span>,
  }),
  integrityHelper.display({
    id: "total",
    header: () => <span className="block text-right">Total</span>,
    meta: { sortValue: (row: IntegrityReport["unbalanced"][number]) => BigInt(row.total) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.total}</span>
    ),
  }),
  integrityHelper.display({
    id: "debits",
    header: () => <span className="block text-right">Debits</span>,
    meta: { sortValue: (row: IntegrityReport["unbalanced"][number]) => BigInt(row.debits) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.debits}</span>
    ),
  }),
  integrityHelper.display({
    id: "credits",
    header: () => <span className="block text-right">Credits</span>,
    meta: { sortValue: (row: IntegrityReport["unbalanced"][number]) => BigInt(row.credits) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.credits}</span>
    ),
  }),
];

const settlementColumns = [
  settlementHelper.display({
    id: "scope",
    header: "Scope",
    cell: ({ row }) => row.original.scope,
  }),
  settlementHelper.display({
    id: "identity",
    header: "Identity",
    meta: { sortValue: (row: Settlement) => row.identity ?? "" },
    cell: ({ row }) => (
      <span className="pixel-num">
        {row.original.identity ? shortValue(row.original.identity, 8) : "Epoch total"}
      </span>
    ),
  }),
  settlementHelper.display({
    id: "amount",
    header: () => <span className="block text-right">Amount</span>,
    meta: { sortValue: (row: Settlement) => BigInt(row.amount) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.amount)}</span>
    ),
  }),
  settlementHelper.display({
    id: "fee",
    header: () => <span className="block text-right">Fee</span>,
    meta: { sortValue: (row: Settlement) => row.feeBps },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.feeBps} bps</span>
    ),
  }),
  settlementHelper.display({
    id: "source",
    header: "Source",
    meta: { sortValue: (row: Settlement) => row.source },
    cell: ({ row }) => <span className="pixel-num">{shortValue(row.original.source, 10)}</span>,
  }),
  settlementHelper.display({
    id: "reference",
    header: "Reference",
    meta: { sortValue: (row: Settlement) => row.reference },
    cell: ({ row }) => (
      <span className="pixel-num">{shortValue(row.original.reference, 10)}</span>
    ),
  }),
  settlementHelper.display({
    id: "status",
    header: "Status",
    meta: { sortValue: (row: Settlement) => row.status },
    cell: ({ row }) => row.original.status,
  }),
];

const allocationColumns = [
  allocationHelper.display({
    id: "user",
    header: "User",
    meta: { sortValue: (row: Allocation) => row.userId },
    cell: ({ row }) => <span className="pixel-num">{shortValue(row.original.userId, 6)}</span>,
  }),
  allocationHelper.display({
    id: "mode",
    header: "Mode",
    meta: { sortValue: (row: Allocation) => row.mode },
    cell: ({ row }) => row.original.mode,
  }),
  allocationHelper.display({
    id: "weight",
    header: () => <span className="block text-right">Weight</span>,
    meta: { sortValue: (row: Allocation) => BigInt(row.weight) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatInteger(row.original.weight)}</span>
    ),
  }),
  allocationHelper.display({
    id: "gross",
    header: () => <span className="block text-right">Gross</span>,
    meta: { sortValue: (row: Allocation) => BigInt(row.gross) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.gross)}</span>
    ),
  }),
  allocationHelper.display({
    id: "fee",
    header: () => <span className="block text-right">Fee</span>,
    meta: { sortValue: (row: Allocation) => BigInt(row.fee) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.fee)}</span>
    ),
  }),
  allocationHelper.display({
    id: "net",
    header: () => <span className="block text-right">Net</span>,
    meta: { sortValue: (row: Allocation) => BigInt(row.net) },
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.net)}</span>
    ),
  }),
];

const auditColumns = [
  auditHelper.display({
    id: "createdAt",
    header: "Time",
    meta: { sortValue: (row: AuditEvent) => row.createdAt ?? "" },
    cell: ({ row }) => <span className="pixel-num">{formatTimestamp(row.original.createdAt)}</span>,
  }),
  auditHelper.display({
    id: "actor",
    header: "Actor",
    meta: { sortValue: (row: AuditEvent) => row.actorId },
    cell: ({ row }) => (
      <span className="pixel-num">
        {row.original.actorType} {shortValue(row.original.actorId, 6)}
      </span>
    ),
  }),
  auditHelper.display({
    id: "action",
    header: "Action",
    meta: { sortValue: (row: AuditEvent) => row.action },
    cell: ({ row }) => row.original.action,
  }),
  auditHelper.display({
    id: "target",
    header: "Target",
    meta: { sortValue: (row: AuditEvent) => row.targetId },
    cell: ({ row }) => (
      <span className="pixel-num">
        {row.original.targetType} {shortValue(row.original.targetId, 6)}
      </span>
    ),
  }),
  auditHelper.display({
    id: "request",
    header: "Request",
    meta: { sortValue: (row: AuditEvent) => row.requestId ?? "" },
    cell: ({ row }) => <span className="pixel-num">{row.original.requestId ?? "—"}</span>,
  }),
];

export function RecentUsersTable({ users }: { users: OpsRecentUser[] }) {
  return (
    <DataTable
      data={users}
      columns={recentColumns}
      label="Recent accounts"
      sortable
      pageSize={10}
      dense
    />
  );
}

export function IntegrityTable({
  rows,
}: {
  rows: IntegrityReport["unbalanced"];
}) {
  return (
    <DataTable
      data={rows}
      columns={integrityColumns}
      label="Unbalanced ledger transactions"
      sortable
      pageSize={10}
      dense
    />
  );
}

export function SettlementTable({ rows }: { rows: Settlement[] }) {
  return (
    <DataTable
      data={rows}
      columns={settlementColumns}
      label="Imported settlements"
      sortable
      pageSize={10}
      dense
      empty={<p>No settlements.</p>}
    />
  );
}

export function AllocationTable({ rows }: { rows: Allocation[] }) {
  return (
    <DataTable
      data={rows}
      columns={allocationColumns}
      label="Epoch allocations"
      sortable
      pageSize={10}
      dense
      empty={<p>No allocations.</p>}
    />
  );
}

export function AuditTable({
  rows,
  auditAction,
  payoutStatus,
  epochQueryRaw,
}: {
  rows: AuditEvent[];
  auditAction: string | null;
  payoutStatus: string | null;
  epochQueryRaw: string | null;
}) {
  const toolbar = (
    <HudToolbar>
      <form method="get" action="/ops#ledger-audit" className="flex flex-wrap items-end gap-3">
        {epochQueryRaw ? <input type="hidden" name="epoch" value={epochQueryRaw} /> : null}
        {payoutStatus ? <input type="hidden" name="status" value={payoutStatus} /> : null}
        <div className="space-y-1.5">
          <Label htmlFor="audit-action">Action</Label>
          <Input
            id="audit-action"
            name="action"
            defaultValue={auditAction ?? ""}
            className="w-48"
            placeholder="payout.paid"
          />
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>
      <div className="pixel-toolbar-spacer" />
      <div className="pb-0.5">
        <RefreshButton />
      </div>
    </HudToolbar>
  );

  return (
    <DataTable
      data={rows}
      columns={auditColumns}
      label="Ledger audit events"
      sortable
      pageSize={15}
      dense
      toolbar={toolbar}
      empty={<p>No events.</p>}
    />
  );
}

export function AdminPayoutTable({
  rows,
  payoutStatus,
  epochQueryRaw,
  auditAction,
  onVerify,
  onApprove,
  onMarkPaid,
  onCancel,
}: {
  rows: Payout[];
  payoutStatus: string | null;
  epochQueryRaw: string | null;
  auditAction: string | null;
  onVerify: () => void;
  onApprove: (payout: Payout) => void;
  onMarkPaid: (payout: Payout) => void;
  onCancel: (payout: Payout) => void;
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmKind, setConfirmKind] = useState<"approve" | "cancel" | null>(null);
  const [bulkPending, setBulkPending] = useState(false);

  const selectedRows = rows.filter((payout) => selectedIds.has(payout.id));
  const approveTargets = selectedRows.filter((payout) => payout.status === "requested");
  const cancelTargets = selectedRows.filter(
    (payout) => payout.status === "requested" || payout.status === "approved",
  );

  async function submitBulk(kind: "approve" | "cancel"): Promise<void> {
    const targets = kind === "approve" ? approveTargets : cancelTargets;
    if (targets.length === 0) return;
    setBulkPending(true);
    let done = 0;
    let failed = 0;
    for (const payout of targets) {
      const result = await poolMutation(
        `/api/v1/admin/payouts/${encodeURIComponent(payout.id)}/${kind}`,
        { method: "POST", parse: parsePayoutResponse },
      );
      if (result.ok) done += 1;
      else failed += 1;
    }
    setBulkPending(false);
    setConfirmKind(null);
    setSelectedIds(new Set());
    if (done > 0) {
      toast.success(
        `${done} payout${done === 1 ? "" : "s"} ${kind === "approve" ? "approved" : "cancelled"}.`,
      );
    }
    if (failed > 0) toast.error(`${failed} payout${failed === 1 ? "" : "s"} failed.`);
    router.refresh();
  }

  const columns = useMemo(
    () => [
      payoutHelper.display({
        id: "requested",
        header: "Requested",
    meta: { sortValue: (row: Payout) => row.requestedAt },
        cell: ({ row }) => (
          <span className="pixel-num">{formatTimestamp(row.original.requestedAt)}</span>
        ),
      }),
      payoutHelper.display({
        id: "user",
        header: "User",
    meta: { sortValue: (row: Payout) => row.userId },
        cell: ({ row }) => <span className="pixel-num">{shortValue(row.original.userId, 6)}</span>,
      }),
      payoutHelper.display({
        id: "amount",
        header: () => <span className="block text-right">Amount</span>,
    meta: { sortValue: (row: Payout) => BigInt(row.amount) },
        cell: ({ row }) => (
          <span className="pixel-num block text-right">{formatQu(row.original.amount)}</span>
        ),
      }),
      payoutHelper.display({
        id: "status",
        header: "Status",
    meta: { sortValue: (row: Payout) => row.status },
        cell: ({ row }) => <PayoutStatusBadge status={row.original.status} />,
      }),
      payoutHelper.display({
        id: "destination",
        header: "Destination",
    meta: { sortValue: (row: Payout) => row.address },
        cell: ({ row }) => (
          <span className="pixel-num">{shortValue(row.original.address, 8)}</span>
        ),
      }),
      payoutHelper.display({
        id: "reference",
        header: "Reference",
    meta: { sortValue: (row: Payout) => row.txReference ?? "" },
        cell: ({ row }) => (
          <span className="pixel-num">{row.original.txReference ?? "—"}</span>
        ),
      }),
      payoutHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const payout = row.original;
          const actions: RowAction[] = [];
          if (payout.status === "requested") {
            actions.push({
              label: "Approve",
              icon: <CheckCircleIcon size={15} aria-hidden="true" />,
              onSelect: () => onApprove(payout),
            });
          }
          if (payout.status === "approved") {
            actions.push({
              label: "Mark paid",
              icon: <CheckCircleIcon size={15} aria-hidden="true" />,
              onSelect: () => onMarkPaid(payout),
            });
          }
          if (payout.status === "requested" || payout.status === "approved") {
            actions.push({
              label: "Cancel",
              tone: "destructive",
              icon: <TrashBinMinimalisticIcon size={15} aria-hidden="true" />,
              onSelect: () => onCancel(payout),
            });
          }
          if (actions.length === 0) {
            return (
              <span className="block text-right">
                <span className="pixel-num text-muted-foreground">—</span>
              </span>
            );
          }
          return (
            <div className="pixel-row-actions">
              <RowActionMenu label={payout.id} actions={actions} />
            </div>
          );
        },
      }),
    ],
    [onApprove, onCancel, onMarkPaid],
  );

  const toolbar = (
    <HudToolbar>
      <Button variant="outline" onClick={onVerify}>
        <ShieldCheckIcon size={16} aria-hidden="true" />
        Verify destination
      </Button>
      <form method="get" action="/ops#admin-payouts" className="flex flex-wrap items-end gap-3">
        {epochQueryRaw ? <input type="hidden" name="epoch" value={epochQueryRaw} /> : null}
        {auditAction ? <input type="hidden" name="action" value={auditAction} /> : null}
        <div className="space-y-1.5">
          <Label htmlFor="payout-status">Status</Label>
          <IconSelect
            id="payout-status"
            name="status"
            defaultValue={payoutStatus ?? ""}
            className="w-44"
            options={[
              { value: "", label: "All", icon: <ListCheckIcon size={14} /> },
              { value: "requested", label: "Requested", icon: <ClockCircleIcon size={14} /> },
              { value: "approved", label: "Approved", icon: <CheckCircleIcon size={14} /> },
              { value: "paid", label: "Paid", icon: <WalletIcon size={14} /> },
              { value: "cancelled", label: "Cancelled", icon: <CloseCircleIcon size={14} /> },
            ]}
          />
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>
      <div className="pixel-toolbar-spacer" />
      <div className="pb-0.5">
        <RefreshButton onRefresh={() => setSelectedIds(new Set())} />
      </div>
    </HudToolbar>
  );

  return (
    <>
    <DataTable
      data={rows}
      columns={columns}
      label="Payout approval queue"
      sortable
      pageSize={10}
      dense
      selection={{
        selectedIds,
        onChange: setSelectedIds,
        getId: (payout) => payout.id,
        rowLabel: (payout) => payout.id,
      }}
      toolbar={toolbar}
      empty={<p>No payouts.</p>}
    />

    <BulkActionBar
      count={selectedIds.size}
      onClear={() => setSelectedIds(new Set())}
      actions={[
        {
          label: `Approve${approveTargets.length > 0 ? ` (${approveTargets.length})` : ""}`,
          icon: <CheckCircleIcon size={15} aria-hidden="true" />,
          disabled: approveTargets.length === 0 || bulkPending,
          onSelect: () => setConfirmKind("approve"),
        },
        {
          label: `Cancel${cancelTargets.length > 0 ? ` (${cancelTargets.length})` : ""}`,
          icon: <TrashBinMinimalisticIcon size={15} aria-hidden="true" />,
          tone: "destructive",
          disabled: cancelTargets.length === 0 || bulkPending,
          onSelect: () => setConfirmKind("cancel"),
        },
      ]}
    />

    <Dialog open={confirmKind !== null} onOpenChange={() => setConfirmKind(null)}>
      <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>
              {confirmKind === "approve" ? "Approve selected payouts?" : "Cancel selected payouts?"}
            </DialogTitle>
            <DialogDescription>
              {confirmKind === "approve"
                ? `${approveTargets.length} request${approveTargets.length === 1 ? "" : "s"} will be approved. Approval does not move funds.`
                : `${cancelTargets.length} request${cancelTargets.length === 1 ? "" : "s"} will be cancelled and the reserve released.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmKind(null)}>
              Keep
            </Button>
            <Button
              type="button"
              variant={confirmKind === "cancel" ? "destructive" : "default"}
              disabled={bulkPending}
              onClick={() => confirmKind && void submitBulk(confirmKind)}
            >
              {bulkPending
                ? "Saving…"
                : confirmKind === "approve"
                  ? "Approve payouts"
                  : "Cancel payouts"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
