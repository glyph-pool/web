"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AddCircleIcon,
  CalendarDateIcon,
  CheckIcon,
  ClockCircleIcon,
  CopyIcon,
  DocumentTextIcon,
  ListCheckIcon,
  MagnifierIcon,
  PenIcon,
  RefreshIcon,
  ServerOffIcon,
  ServerSquareIcon,
  TrashBinMinimalisticIcon,
} from "@solar-icons/react/outline";
import { toast } from "@/lib/toast";

import { BulkActionBar } from "@/components/app/bulk-action-bar";
import { HudToolbar, PixelPageHeader } from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
import { WorkerIdenticon } from "@/components/app/rig-identicon";
import { RowActionMenu } from "@/components/app/row-action-menu";
import { DataTable, columnHelper } from "@/components/data-table";
import { shortValue } from "@/components/features/ledger/format";
import { Button } from "@/components/ui/button";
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

import { ApiFailureNote } from "./api-failure-note";
import { poolMutation } from "./api-client";
import { deviceSummary, formatDay, formatHashrate, formatTimestamp } from "./format";
import { parseIssuedRig, parseSingleRig } from "./parsers";
import { RigCredential } from "./rig-credential";
import { RigStateBadge } from "./rig-state-badge";
import type { ApiFailure, Rig, RigActionIntent } from "./types";
import { MAX_RIG_NAME_LENGTH, validateRigName } from "./validation";

type ActionError = ApiFailure & { intent: RigActionIntent };
type Reveal = { rig: Rig; token: string; intent: "create" | "rotate" };
type StateFilter = "all" | "active" | "revoked";
type SortOrder = "recent" | "name" | "created";

const helper = columnHelper<Rig>();

function failureOf(failure: ApiFailure, intent: RigActionIntent): ActionError {
  return { ...failure, intent };
}

export function WorkersView({
  rigs,
  rigsError,
}: {
  rigs: Rig[];
  rigsError: ApiFailure | null;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<StateFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("recent");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkPending, setBulkPending] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [renameTarget, setRenameTarget] = useState<Rig | null>(null);
  const [renameName, setRenameName] = useState("");
  const [rotateTarget, setRotateTarget] = useState<Rig | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Rig | null>(null);
  const [pending, setPending] = useState<RigActionIntent | null>(null);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeCount = rigs.filter((rig) => rig.revokedAt === null).length;
  const revokedCount = rigs.length - activeCount;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = rigs.filter((rig) => {
      if (stateFilter === "active" && rig.revokedAt !== null) return false;
      if (stateFilter === "revoked" && rig.revokedAt === null) return false;
      if (!needle) return true;
      return (
        rig.name.toLowerCase().includes(needle) ||
        rig.tokenPrefix.toLowerCase().includes(needle)
      );
    });

    return [...rows].sort((left, right) => {
      if (sortOrder === "name") return left.name.localeCompare(right.name);
      if (sortOrder === "created") {
        return (right.createdAt ?? "").localeCompare(left.createdAt ?? "");
      }
      return (right.lastSeenAt ?? "").localeCompare(left.lastSeenAt ?? "");
    });
  }, [query, rigs, sortOrder, stateFilter]);

  const filtersActive =
    query.trim().length > 0 || stateFilter !== "all" || sortOrder !== "recent";

  const selectedWorkers = rigs.filter(
    (rig) => selectedIds.has(rig.id) && rig.revokedAt === null,
  );

  async function copyPrefix(rig: Rig): Promise<void> {
    try {
      await navigator.clipboard.writeText(rig.tokenPrefix);
      setCopiedId(rig.id);
      window.setTimeout(() => setCopiedId(null), 1_600);
    } catch {
      toast.error("Clipboard unavailable.");
    }
  }

  function openCreate(): void {
    setActionError(null);
    setValidationError(null);
    setCreateName("");
    setCreateOpen(true);
  }

  function openRename(rig: Rig): void {
    setActionError(null);
    setValidationError(null);
    setRenameName(rig.name);
    setRenameTarget(rig);
  }

  function openRotate(rig: Rig): void {
    setActionError(null);
    setRotateTarget(rig);
  }

  function openRevoke(rig: Rig): void {
    setActionError(null);
    setRevokeTarget(rig);
  }

  async function submitCreate(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const name = validateRigName(createName);
    if (!name.ok) {
      setValidationError(name.error);
      return;
    }
    setValidationError(null);
    setPending("create");
    setActionError(null);
    const result = await poolMutation("/api/v1/rigs", {
      method: "POST",
      body: { name: name.name },
      parse: parseIssuedRig,
    });
    setPending(null);
    if (!result.ok) {
      setActionError(failureOf(result.failure, "create"));
      return;
    }
    setCreateOpen(false);
    setReveal({ rig: result.data.rig, token: result.data.token, intent: "create" });
    toast.success(`Worker "${result.data.rig.name}" created.`);
    router.refresh();
  }

  async function submitRename(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!renameTarget) return;
    const name = validateRigName(renameName);
    if (!name.ok) {
      setValidationError(name.error);
      return;
    }
    setValidationError(null);
    setPending("rename");
    setActionError(null);
    const result = await poolMutation(`/api/v1/rigs/${encodeURIComponent(renameTarget.id)}`, {
      method: "PATCH",
      body: { name: name.name },
      parse: parseSingleRig,
    });
    setPending(null);
    if (!result.ok) {
      setActionError(failureOf(result.failure, "rename"));
      return;
    }
    setRenameTarget(null);
    toast.success(`Worker renamed to "${result.data.name}".`);
    router.refresh();
  }

  async function submitRotate(): Promise<void> {
    if (!rotateTarget) return;
    setPending("rotate");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/rigs/${encodeURIComponent(rotateTarget.id)}/rotate`,
      { method: "POST", parse: parseIssuedRig },
    );
    setPending(null);
    if (!result.ok) {
      setActionError(failureOf(result.failure, "rotate"));
      return;
    }
    setRotateTarget(null);
    setReveal({ rig: result.data.rig, token: result.data.token, intent: "rotate" });
    toast.success(`New Worker ID issued for "${result.data.rig.name}".`);
    router.refresh();
  }

  async function submitRevoke(): Promise<void> {
    if (!revokeTarget) return;
    setPending("revoke");
    setActionError(null);
    const result = await poolMutation(`/api/v1/rigs/${encodeURIComponent(revokeTarget.id)}`, {
      method: "DELETE",
      parse: (value) => (value === null ? true : null),
    });
    setPending(null);
    if (!result.ok) {
      setActionError(failureOf(result.failure, "revoke"));
      return;
    }
    setRevokeTarget(null);
    toast.success("Worker revoked.");
    router.refresh();
  }

  async function submitBulkRevoke(): Promise<void> {
    if (selectedWorkers.length === 0) return;
    setBulkPending(true);
    let revoked = 0;
    let failed = 0;
    for (const rig of selectedWorkers) {
      const result = await poolMutation(`/api/v1/rigs/${encodeURIComponent(rig.id)}`, {
        method: "DELETE",
        parse: (value) => (value === null ? true : null),
      });
      if (result.ok) revoked += 1;
      else failed += 1;
    }
    setBulkPending(false);
    setBulkConfirmOpen(false);
    setSelectedIds(new Set());
    if (revoked > 0) toast.success(`${revoked} worker${revoked === 1 ? "" : "s"} revoked.`);
    if (failed > 0) toast.error(`${failed} worker${failed === 1 ? "" : "s"} could not be revoked.`);
    router.refresh();
  }

  const columns = useMemo(
    () => [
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
          <span className="flex items-center gap-2">
            <span className="pixel-num text-muted-foreground">
              {row.original.tokenPrefix}…
            </span>
            <button
              type="button"
              className="pixel-row-action pixel-row-action-icon"
              aria-label={`Copy Worker ID prefix for ${row.original.name}`}
              onClick={() => void copyPrefix(row.original)}
            >
              {copiedId === row.original.id ? (
                <CheckIcon size={14} aria-hidden="true" />
              ) : (
                <CopyIcon size={14} aria-hidden="true" />
              )}
            </button>
          </span>
        ),
      }),
      helper.display({
        id: "state",
        header: "State",
        cell: ({ row }) => <RigStateBadge rig={row.original} />,
      }),
      helper.display({
        id: "mode",
        header: "Mode",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.mode === "solo"
              ? "Solo"
              : row.original.mode === "pplns"
                ? "PPLNS"
                : "Not reported"}
          </span>
        ),
      }),
      helper.display({
        id: "hashrate",
        header: "Hashrate",
        cell: ({ row }) => (
          <span className="pixel-num">
            {formatHashrate(row.original.telemetry?.hashesPerSecond)}
            {row.original.telemetry?.state && row.original.telemetry.state !== "running"
              ? ` · ${row.original.telemetry.state}`
              : ""}
          </span>
        ),
      }),
      helper.display({
        id: "devices",
        header: "Devices",
        cell: ({ row }) => {
          const telemetry = row.original.telemetry;
          return (
            <span className="pixel-num text-muted-foreground">
              {deviceSummary(telemetry?.devices)}
              {telemetry?.threads ? ` · ${telemetry.threads} threads` : ""}
              {telemetry?.backend ? ` · ${telemetry.backend}` : ""}
            </span>
          );
        },
      }),
      helper.display({
        id: "lanes",
        header: "Lanes",
        cell: ({ row }) => {
          const lanes = row.original.telemetry?.lanes ?? [];
          if (lanes.length === 0) {
            return <span className="pixel-num text-muted-foreground">not reported</span>;
          }
          return (
            <span className="flex flex-col gap-0.5">
              {lanes.map((lane) => (
                <span
                  key={lane.lane}
                  className="pixel-num text-[11px] text-muted-foreground"
                  title={`${lane.identity ?? "no identity"} · ${lane.jobId ?? "no job"}`}
                >
                  L{lane.lane} ·{" "}
                  {lane.identity ? shortValue(lane.identity, 6) : "no identity"} ·{" "}
                  {lane.jobId ? shortValue(lane.jobId, 6) : "no job"}
                </span>
              ))}
            </span>
          );
        },
      }),
      helper.display({
        id: "job",
        header: "Current job",
        cell: ({ row }) => (
          <span className="pixel-num text-muted-foreground">
            {row.original.telemetry?.jobId
              ? `${row.original.telemetry.jobId.slice(0, 8)}…`
              : "not reported"}
          </span>
        ),
      }),
      helper.display({
        id: "shares",
        header: "Shares",
        cell: ({ row }) => {
          const shares = row.original.telemetry?.shares;
          return (
            <span className="pixel-num text-muted-foreground">
              {shares
                ? `${shares.accepted} accepted · ${shares.rejected} rejected`
                : "not reported"}
            </span>
          );
        },
      }),
      helper.display({
        id: "created",
        header: "Created",
        cell: ({ row }) => (
          <span
            className="pixel-num text-muted-foreground"
            title={row.original.createdAt ? formatTimestamp(row.original.createdAt) : undefined}
          >
            {row.original.createdAt ? formatDay(row.original.createdAt) : "—"}
          </span>
        ),
      }),
      helper.display({
        id: "lastSeen",
        header: "Last seen",
        cell: ({ row }) => (
          <span className="pixel-num">
            {row.original.lastSeenAt ? formatTimestamp(row.original.lastSeenAt) : "Never"}
          </span>
        ),
      }),
      helper.display({
        id: "rotated",
        header: "Rotated",
        cell: ({ row }) => (
          <span
            className="pixel-num text-muted-foreground"
            title={row.original.rotatedAt ? formatTimestamp(row.original.rotatedAt) : undefined}
          >
            {row.original.rotatedAt ? formatDay(row.original.rotatedAt) : "—"}
          </span>
        ),
      }),
      helper.display({
        id: "revoked",
        header: "Revoked",
        cell: ({ row }) => (
          <span
            className="pixel-num text-muted-foreground"
            title={row.original.revokedAt ? formatTimestamp(row.original.revokedAt) : undefined}
          >
            {row.original.revokedAt ? formatDay(row.original.revokedAt) : "—"}
          </span>
        ),
      }),
      helper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const rig = row.original;
          if (rig.revokedAt !== null) {
            return (
              <span className="block text-right">
                <span className="pixel-num text-muted-foreground">—</span>
              </span>
            );
          }
          return (
            <div className="pixel-row-actions">
              <RowActionMenu
                label={rig.name}
                actions={[
                  {
                    label: "Rename",
                    icon: <PenIcon size={15} aria-hidden="true" />,
                    onSelect: () => openRename(rig),
                  },
                  {
                    label: "Rotate Worker ID",
                    icon: <RefreshIcon size={15} aria-hidden="true" />,
                    onSelect: () => openRotate(rig),
                  },
                  {
                    label: "Revoke rig",
                    tone: "destructive",
                    icon: <TrashBinMinimalisticIcon size={15} aria-hidden="true" />,
                    onSelect: () => openRevoke(rig),
                  },
                ]}
              />
            </div>
          );
        },
      }),
    ],
    [copiedId],
  );

  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Workers"
        meta={`${rigs.length} total · ${activeCount} active · ${revokedCount} revoked`}
        actions={
          <Button onClick={openCreate}>
            <AddCircleIcon size={16} aria-hidden="true" />
            Create worker
          </Button>
        }
      />

      {rigsError ? (
        <div className="space-y-4">
          <ApiFailureNote failure={rigsError} title="Worker list unavailable" />
          <Button variant="outline" onClick={() => router.refresh()}>
            <RefreshIcon size={15} aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <section aria-label="Worker list">
          <DataTable
            data={filtered}
            columns={columns}
            label="Workers on this account"
            pageSize={10}
            dense
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              getId: (rig) => rig.id,
              rowLabel: (rig) => rig.name,
            }}
            toolbar={
              <HudToolbar>
                <div className="pixel-toolbar-field">
                  <span className="pixel-toolbar-meta">Search</span>
                  <div className="pixel-search">
                    <MagnifierIcon size={14} aria-hidden="true" />
                    <Input
                      type="search"
                      aria-label="Search rigs"
                      placeholder="Name or Worker ID prefix"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                </div>
                <div className="pixel-toolbar-field">
                  <label className="pixel-toolbar-meta" htmlFor="rig-state-filter">
                    State
                  </label>
                  <IconSelect
                    id="rig-state-filter"
                    className="w-40"
                    value={stateFilter}
                    onValueChange={(value) => setStateFilter(value as StateFilter)}
                    options={[
                      { value: "all", label: "All states", icon: <ListCheckIcon size={14} /> },
                      { value: "active", label: "Active", icon: <ServerSquareIcon size={14} /> },
                      { value: "revoked", label: "Revoked", icon: <ServerOffIcon size={14} /> },
                    ]}
                  />
                </div>
                <div className="pixel-toolbar-field">
                  <label className="pixel-toolbar-meta" htmlFor="rig-sort">
                    Sort
                  </label>
                  <IconSelect
                    id="rig-sort"
                    className="w-40"
                    value={sortOrder}
                    onValueChange={(value) => setSortOrder(value as SortOrder)}
                    options={[
                      { value: "recent", label: "Last seen", icon: <ClockCircleIcon size={14} /> },
                      { value: "created", label: "Newest", icon: <CalendarDateIcon size={14} /> },
                      { value: "name", label: "Name", icon: <DocumentTextIcon size={14} /> },
                    ]}
                  />
                </div>
                <div className="pixel-toolbar-spacer" />
                <div className="flex items-center gap-2 pb-0.5">
                  {filtersActive ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setQuery("");
                        setStateFilter("all");
                        setSortOrder("recent");
                      }}
                    >
                      Clear
                    </Button>
                  ) : null}
                  <RefreshButton onRefresh={() => setSelectedIds(new Set())} />
                </div>
              </HudToolbar>
            }
            empty={
              rigs.length === 0 ? (
                <div className="pixel-empty">
                  <ServerSquareIcon size={22} aria-hidden="true" />
                  <span className="pixel-empty-title">No workers</span>
                  <p>Create a worker to issue its credential.</p>
                  <Button size="sm" onClick={openCreate}>
                    <AddCircleIcon size={15} aria-hidden="true" />
                    Create worker
                  </Button>
                </div>
              ) : (
                <div className="pixel-empty">
                  <span className="pixel-empty-title">No matching rigs</span>
                  <p>Adjust the search or state filter.</p>
                </div>
              )
            }
          />
        </section>
      )}

      <BulkActionBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        actions={[
          {
            label: `Revoke${selectedWorkers.length > 0 ? ` (${selectedWorkers.length})` : ""}`,
            icon: <TrashBinMinimalisticIcon size={15} aria-hidden="true" />,
            tone: "destructive",
            disabled: selectedWorkers.length === 0 || bulkPending,
            onSelect: () => setBulkConfirmOpen(true),
          },
        ]}
      />

      <Dialog
        open={bulkConfirmOpen}
        onOpenChange={setBulkConfirmOpen}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Revoke selected rigs?</DialogTitle>
            <DialogDescription>
              {selectedWorkers.length} active rig{selectedWorkers.length === 1 ? "" : "s"} will stop
              authenticating. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBulkConfirmOpen(false)}>
              Keep rigs
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={bulkPending}
              onClick={() => void submitBulkRevoke()}
            >
              {bulkPending ? "Revoking…" : "Revoke workers"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) {
            setActionError(null);
            setValidationError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Create worker</DialogTitle>
            <DialogDescription>Name this machine.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitCreate} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="new-rig-name">Worker name</Label>
              <Input
                id="new-rig-name"
                value={createName}
                onChange={(event) => setCreateName(event.target.value)}
                maxLength={MAX_RIG_NAME_LENGTH}
                required
                autoComplete="off"
                spellCheck={false}
                placeholder="Basement 01"
              />
            </div>
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "create" ? (
              <ApiFailureNote failure={actionError} title="Worker not created" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "create"}>
                {pending === "create" ? "Creating…" : "Create worker"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRenameTarget(null);
            setActionError(null);
            setValidationError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {renameTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Rename rig</DialogTitle>
              </DialogHeader>
              <form onSubmit={submitRename} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="rename-rig-name">Worker name</Label>
                  <Input
                    id="rename-rig-name"
                    value={renameName}
                    onChange={(event) => setRenameName(event.target.value)}
                    maxLength={MAX_RIG_NAME_LENGTH}
                    required
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                {validationError ? (
                  <p role="alert" className="pixel-inline-error">
                    {validationError}
                  </p>
                ) : null}
                {actionError?.intent === "rename" ? (
                  <ApiFailureNote failure={actionError} title="Worker not renamed" />
                ) : null}
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setRenameTarget(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={pending === "rename"}>
                    {pending === "rename" ? "Saving…" : "Save name"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={rotateTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRotateTarget(null);
            setActionError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {rotateTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Rotate Worker ID?</DialogTitle>
                <DialogDescription>
                  Issues a new Worker ID for {rotateTarget.name}. The current ID stops working.
                </DialogDescription>
              </DialogHeader>
              {actionError?.intent === "rotate" ? (
                <ApiFailureNote failure={actionError} title="Worker ID not rotated" />
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRotateTarget(null)}>
                  Cancel
                </Button>
                <Button type="button" disabled={pending === "rotate"} onClick={submitRotate}>
                  {pending === "rotate" ? "Rotating…" : "Rotate Worker ID"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevokeTarget(null);
            setActionError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {revokeTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Revoke this rig?</DialogTitle>
                <DialogDescription>
                  {revokeTarget.name} stops authenticating. This cannot be undone.
                </DialogDescription>
              </DialogHeader>
              {actionError?.intent === "revoke" ? (
                <ApiFailureNote failure={actionError} title="Worker not revoked" />
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRevokeTarget(null)}>
                  Keep rig
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending === "revoke"}
                  onClick={submitRevoke}
                >
                  {pending === "revoke" ? "Revoking…" : "Revoke rig"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={reveal !== null}
        onOpenChange={(open) => {
          if (!open) setReveal(null);
        }}
      >
        <DialogContent className="pixel-dialog">
          {reveal ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {reveal.intent === "create" ? "Worker ID created" : "New Worker ID issued"}
                </DialogTitle>
                <DialogDescription>Copy now. Shown once.</DialogDescription>
              </DialogHeader>
              <RigCredential rigId={reveal.token} label={`Worker ID for ${reveal.rig.name}`} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setReveal(null)}>
                  Done
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
