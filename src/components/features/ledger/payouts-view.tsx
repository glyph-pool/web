"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CheckCircleIcon,
  ClockCircleIcon,
  ListCheckIcon,
  CloseCircleIcon,
  MagnifierIcon,
  SendSquareIcon,
  TrashBinMinimalisticIcon,
  WalletIcon,
} from "@solar-icons/react/outline";
import { toast } from "@/lib/toast";

import {
  HudPanel,
  HudToolbar,
  PixelPageHeader,
  StatusBadge,
} from "@/components/app/hud";
import { BulkActionBar } from "@/components/app/bulk-action-bar";
import { RefreshButton } from "@/components/app/refresh-button";
import { DataTable, columnHelper } from "@/components/data-table";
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

import { ApiFailureNote } from "../miner/api-failure-note";
import { poolMutation } from "../miner/api-client";
import { formatTimestamp } from "../miner/format";
import type { ApiFailure } from "../miner/types";
import { formatInteger, formatQu, formatStatus, shortValue } from "./format";
import { parseDestinationResponse, parsePayoutResponse } from "./parsers";
import { PayoutStatusBadge } from "./payout-status-badge";
import type {
  Balance,
  Credit,
  CreditSummary,
  Payout,
  PayoutDestination,
  UserAllocation,
} from "./types";
import { validateAmount, validateQubicAddress } from "./validation";

type ActionIntent = "destination" | "request" | "cancel";
type ActionError = ApiFailure & { intent: ActionIntent };
type StatusFilter = "all" | Payout["status"];

const payoutHelper = columnHelper<Payout>();
const creditHelper = columnHelper<Credit>();
const allocationHelper = columnHelper<UserAllocation>();

const creditColumns = [
  creditHelper.display({
    id: "identity",
    header: "Identity",
    cell: ({ row }) => <span className="pixel-num">{shortValue(row.original.identity, 8)}</span>,
  }),
  creditHelper.display({
    id: "epoch",
    header: () => <span className="block text-right">Work epoch</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.workEpoch}</span>
    ),
  }),
  creditHelper.display({
    id: "mode",
    header: "Mode",
    cell: ({ row }) => row.original.mode,
  }),
  creditHelper.display({
    id: "weight",
    header: () => <span className="block text-right">Weight</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatInteger(row.original.weight)}</span>
    ),
  }),
  creditHelper.display({
    id: "evidence",
    header: "Evidence",
    cell: ({ row }) => row.original.evidence.replaceAll("_", " "),
  }),
  creditHelper.display({
    id: "created",
    header: "Recorded",
    cell: ({ row }) => <span className="pixel-num">{formatTimestamp(row.original.createdAt)}</span>,
  }),
];

const allocationColumns = [
  allocationHelper.display({
    id: "revenueEpoch",
    header: () => <span className="block text-right">Revenue epoch</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.revenueEpoch}</span>
    ),
  }),
  allocationHelper.display({
    id: "workEpoch",
    header: () => <span className="block text-right">Work epoch</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{row.original.workEpoch}</span>
    ),
  }),
  allocationHelper.display({
    id: "mode",
    header: "Mode",
    cell: ({ row }) => row.original.mode,
  }),
  allocationHelper.display({
    id: "weight",
    header: () => <span className="block text-right">Weight</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatInteger(row.original.weight)}</span>
    ),
  }),
  allocationHelper.display({
    id: "gross",
    header: () => <span className="block text-right">Gross</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.gross)}</span>
    ),
  }),
  allocationHelper.display({
    id: "fee",
    header: () => <span className="block text-right">Fee</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.fee)}</span>
    ),
  }),
  allocationHelper.display({
    id: "net",
    header: () => <span className="block text-right">Net</span>,
    cell: ({ row }) => (
      <span className="pixel-num block text-right">{formatQu(row.original.net)}</span>
    ),
  }),
];

export type PayoutsViewProps = {
  balance: Balance | null;
  balanceError: ApiFailure | null;
  destination: PayoutDestination | null;
  destinationError: ApiFailure | null;
  payouts: Payout[];
  payoutsError: ApiFailure | null;
  allocations: UserAllocation[];
  allocationsError: ApiFailure | null;
  credits: Credit[];
  creditsError: ApiFailure | null;
  creditEpoch: number | null;
  creditSummary: CreditSummary | null;
  creditSummaryError: ApiFailure | null;
  epochQueryError: string | null;
  epochInput: string | null;
  idempotencyKey: string;
};

export function PayoutsView(props: PayoutsViewProps) {
  const {
    balance,
    balanceError,
    destination,
    destinationError,
    payouts,
    payoutsError,
    allocations,
    allocationsError,
    credits,
    creditsError,
    creditEpoch,
    creditSummary,
    creditSummaryError,
    epochQueryError,
    epochInput,
    idempotencyKey,
  } = props;
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkPending, setBulkPending] = useState(false);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Payout | null>(null);
  const [address, setAddress] = useState(destination?.address ?? "");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [amount, setAmount] = useState("");
  const [pending, setPending] = useState<ActionIntent | null>(null);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const destinationVerified = destination?.status === "verified";
  const availableIsZero = balance !== null && balance.available === "0";
  const requestBlockedReason = (() => {
    if (destinationError || balanceError) return "Ledger unavailable.";
    if (!destination) return "Set a destination first.";
    if (!destinationVerified) return "Destination unverified.";
    if (!balance) return "Balance not reported.";
    if (availableIsZero) return "Available balance is 0 QU.";
    return null;
  })();

  const filteredPayouts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return payouts.filter((payout) => {
      if (statusFilter !== "all" && payout.status !== statusFilter) return false;
      if (!needle) return true;
      return (
        payout.address.toLowerCase().includes(needle) ||
        payout.amount.toLowerCase().includes(needle) ||
        payout.id.toLowerCase().includes(needle)
      );
    });
  }, [payouts, query, statusFilter]);

  const payoutFiltersActive = query.trim().length > 0 || statusFilter !== "all";

  const selectedPayouts = payouts.filter(
    (payout) =>
      selectedIds.has(payout.id) &&
      (payout.status === "requested" || payout.status === "approved"),
  );

  async function submitBulkCancel(): Promise<void> {
    if (selectedPayouts.length === 0) return;
    setBulkPending(true);
    let cancelled = 0;
    let failed = 0;
    for (const payout of selectedPayouts) {
      const result = await poolMutation(
        `/api/v1/me/payouts/${encodeURIComponent(payout.id)}/cancel`,
        { method: "POST", parse: parsePayoutResponse },
      );
      if (result.ok) cancelled += 1;
      else failed += 1;
    }
    setBulkPending(false);
    setBulkConfirmOpen(false);
    setSelectedIds(new Set());
    if (cancelled > 0) {
      toast.success(`${cancelled} request${cancelled === 1 ? "" : "s"} cancelled.`);
    }
    if (failed > 0) {
      toast.error(`${failed} request${failed === 1 ? "" : "s"} could not be cancelled.`);
    }
    router.refresh();
  }

  function openDestination(): void {
    setActionError(null);
    setValidationError(null);
    setAddress(destination?.address ?? "");
    setConfirmReplace(false);
    setDestinationOpen(true);
  }

  function openRequest(): void {
    setActionError(null);
    setValidationError(null);
    setAmount("");
    setRequestOpen(true);
  }

  async function submitDestination(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const checked = validateQubicAddress(address);
    if (!checked.ok) {
      setValidationError(checked.error);
      return;
    }
    if (destination && !confirmReplace) {
      setValidationError("Confirm the reset before saving a new address.");
      return;
    }
    setValidationError(null);
    setPending("destination");
    setActionError(null);
    const result = await poolMutation("/api/v1/me/payout-destination", {
      method: "PUT",
      body: { address: checked.value },
      parse: parseDestinationResponse,
    });
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "destination" });
      return;
    }
    setDestinationOpen(false);
    toast.success("Destination saved. Unverified until an operator verifies it.");
    router.refresh();
  }

  async function submitRequest(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const checked = validateAmount(amount);
    if (!checked.ok) {
      setValidationError(checked.error);
      return;
    }
    setValidationError(null);
    setPending("request");
    setActionError(null);
    const result = await poolMutation("/api/v1/me/payouts", {
      method: "POST",
      body: { amount: checked.value },
      idempotencyKey,
      parse: parsePayoutResponse,
    });
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "request" });
      return;
    }
    setRequestOpen(false);
    toast.success(`Payout request for ${result.data.amount} QU created.`);
    router.refresh();
  }

  async function submitCancel(): Promise<void> {
    if (!cancelTarget) return;
    setPending("cancel");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/me/payouts/${encodeURIComponent(cancelTarget.id)}/cancel`,
      { method: "POST", parse: parsePayoutResponse },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "cancel" });
      return;
    }
    setCancelTarget(null);
    toast.success("Request cancelled. Reserve released.");
    router.refresh();
  }

  const payoutColumns = useMemo(
    () => [
      payoutHelper.display({
        id: "requested",
        header: "Requested",
        cell: ({ row }) => (
          <span className="pixel-num">{formatTimestamp(row.original.requestedAt)}</span>
        ),
      }),
      payoutHelper.display({
        id: "amount",
        header: () => <span className="block text-right">Amount</span>,
        cell: ({ row }) => (
          <span className="pixel-num block text-right">{formatQu(row.original.amount)}</span>
        ),
      }),
      payoutHelper.display({
        id: "status",
        header: "Status",
        cell: ({ row }) => <PayoutStatusBadge status={row.original.status} />,
      }),
      payoutHelper.display({
        id: "destination",
        header: "Destination",
        cell: ({ row }) => (
          <span className="pixel-num">{shortValue(row.original.address, 8)}</span>
        ),
      }),
      payoutHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const payout = row.original;
          const cancellable = payout.status === "requested" || payout.status === "approved";
          return cancellable ? (
            <div className="pixel-row-actions">
              <button
                type="button"
                className="pixel-row-action pixel-row-action-danger"
                onClick={() => {
                  setActionError(null);
                  setCancelTarget(payout);
                }}
              >
                <TrashBinMinimalisticIcon size={14} aria-hidden="true" />
                Cancel
              </button>
            </div>
          ) : (
            <span className="block text-right">
              <span className="pixel-num text-muted-foreground">—</span>
            </span>
          );
        },
      }),
    ],
    [],
  );

  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Payouts"
        actions={
          <Button onClick={openRequest} disabled={requestBlockedReason !== null}>
            <SendSquareIcon size={16} aria-hidden="true" />
            Request payout
          </Button>
        }
      />

      {requestBlockedReason ? (
        <p className="pixel-inline-note">{requestBlockedReason}</p>
      ) : null}

      <div className="space-y-6">
        <HudPanel
          title="Balance"
          id="payout-balance"
          action={
            balance ? (
              <StatusBadge tone={availableIsZero ? "warn" : "ok"}>
                {availableIsZero ? "0 QU available" : "Available"}
              </StatusBadge>
            ) : null
          }
        >
          {balanceError ? (
            <ApiFailureNote failure={balanceError} title="Balance unavailable" />
          ) : !balance ? (
            <p className="pixel-inline-note">Balance not reported.</p>
          ) : (
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="pixel-value-lg">{formatQu(balance.available)}</span>
                <span className="pixel-value-unit">available</span>
              </div>
              <dl className="pixel-facts lg:min-w-[22rem]">
                <div className="pixel-kv-row">
                  <dt>Reserved</dt>
                  <dd className="pixel-num">{formatQu(balance.reserved)}</dd>
                </div>
                <div className="pixel-kv-row">
                  <dt>Paid</dt>
                  <dd className="pixel-num">{formatQu(balance.paid)}</dd>
                </div>
              </dl>
            </div>
          )}
        </HudPanel>

        <HudPanel
          title="Destination"
          id="payout-destination"
          action={
            destination ? (
              <StatusBadge tone={destinationVerified ? "ok" : "warn"}>
                {formatStatus(destination.status)}
              </StatusBadge>
            ) : (
              <StatusBadge tone="idle">None</StatusBadge>
            )
          }
        >
          {destinationError ? (
            <ApiFailureNote failure={destinationError} title="Destination unavailable" />
          ) : (
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-2">
                {destination ? (
                  <>
                    <p className="pixel-num break-all text-foreground">{destination.address}</p>
                    <p className="pixel-inline-note">
                      {destinationVerified ? "Verified." : "Unverified."}
                    </p>
                  </>
                ) : (
                  <p className="pixel-inline-note">No destination.</p>
                )}
              </div>
              <Button variant="outline" onClick={openDestination}>
                {destination ? "Replace destination" : "Set destination"}
              </Button>
            </div>
          )}
        </HudPanel>

      </div>

      <section aria-labelledby="payout-requests">
        <div className="pixel-block-head">
          <h2 id="payout-requests" className="pixel-section-title">
            Payout requests
          </h2>
        </div>
        {payoutsError ? (
          <ApiFailureNote failure={payoutsError} title="Payout requests unavailable" />
        ) : (
          <DataTable
            data={filteredPayouts}
            columns={payoutColumns}
            label="Payout requests"
            pageSize={10}
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              getId: (payout) => payout.id,
              rowLabel: (payout) => payout.id,
            }}
            toolbar={
              <HudToolbar>
                <div className="pixel-toolbar-field">
                  <span className="pixel-toolbar-meta">Search</span>
                  <div className="pixel-search">
                    <MagnifierIcon size={14} aria-hidden="true" />
                    <Input
                      type="search"
                      aria-label="Search payout requests"
                      placeholder="Address, amount, or ID"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                </div>
                <div className="pixel-toolbar-field">
                  <label className="pixel-toolbar-meta" htmlFor="payout-status-filter">
                    Status
                  </label>
                  <IconSelect
                    id="payout-status-filter"
                    className="w-40"
                    value={statusFilter}
                    onValueChange={(value) => setStatusFilter(value as StatusFilter)}
                    options={[
                      { value: "all", label: "All statuses", icon: <ListCheckIcon size={14} /> },
                      { value: "requested", label: "Requested", icon: <ClockCircleIcon size={14} /> },
                      { value: "approved", label: "Approved", icon: <CheckCircleIcon size={14} /> },
                      { value: "paid", label: "Paid", icon: <WalletIcon size={14} /> },
                      { value: "cancelled", label: "Cancelled", icon: <CloseCircleIcon size={14} /> },
                    ]}
                  />
                </div>
                <div className="pixel-toolbar-spacer" />
                <div className="flex items-center gap-2 pb-0.5">
                  {payoutFiltersActive ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setQuery("");
                        setStatusFilter("all");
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
              payouts.length === 0 ? (
                <div className="pixel-empty">
                  <span className="pixel-empty-title">No payout requests</span>
                  <p>Requests appear here after you submit one.</p>
                </div>
              ) : (
                <div className="pixel-empty">
                  <span className="pixel-empty-title">No matching requests</span>
                  <p>Adjust the search or status filter.</p>
                </div>
              )
            }
          />
        )}
      </section>

      <section aria-labelledby="credits">
        <div className="pixel-block-head">
          <h2 id="credits" className="pixel-section-title">
            Confirmed credit
          </h2>
          {creditSummary ? (
            <span className="pixel-toolbar-meta">
              Epoch {creditSummary.workEpoch} · {creditSummary.mode} ·{" "}
              {formatInteger(String(creditSummary.shares))} shares ·{" "}
              {formatInteger(creditSummary.weight)} weight
            </span>
          ) : null}
        </div>
        {creditSummaryError ? (
          <div className="mb-4">
            <ApiFailureNote failure={creditSummaryError} title="Selected epoch unavailable" />
          </div>
        ) : null}
        {creditsError ? (
          <ApiFailureNote failure={creditsError} title="Credit unavailable" />
        ) : (
          <DataTable
            data={credits}
            columns={creditColumns}
            label={`Confirmed share credit${creditEpoch === null ? "" : ` for epoch ${creditEpoch}`}`}
            pageSize={10}
            toolbar={
              <HudToolbar>
                <form
                  method="get"
                  action="/payouts#credits"
                  className="flex flex-wrap items-end gap-3"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="credit-epoch">Work epoch</Label>
                    <Input
                      id="credit-epoch"
                      name="epoch"
                      defaultValue={epochInput ?? ""}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      className="w-32"
                      placeholder="Epoch"
                    />
                  </div>
                  <Button type="submit" variant="outline">
                    Load epoch
                  </Button>
                </form>
                <div className="pixel-toolbar-spacer" />
                <div className="flex items-center gap-2 pb-0.5">
                  <RefreshButton onRefresh={() => setSelectedIds(new Set())} />
                </div>
              </HudToolbar>
            }
            empty={<p>No credit for this epoch.</p>}
          />
        )}
        {epochQueryError ? <p className="pixel-inline-error mt-3">{epochQueryError}</p> : null}
        {!creditSummary && !creditsError ? (
          <p className="pixel-inline-note mt-3">No credit summary for this epoch.</p>
        ) : null}
      </section>

      <section aria-labelledby="allocations">
        <div className="pixel-block-head">
          <h2 id="allocations" className="pixel-section-title">
            Revenue allocations
          </h2>
          <RefreshButton onRefresh={() => setSelectedIds(new Set())} />
        </div>
        {allocationsError ? (
          <ApiFailureNote failure={allocationsError} title="Allocations unavailable" />
        ) : (
          <DataTable
            data={allocations}
            columns={allocationColumns}
            label="Revenue allocations"
            pageSize={10}
            empty={<p>No allocations.</p>}
          />
        )}
      </section>

      <BulkActionBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        actions={[
          {
            label: `Cancel${selectedPayouts.length > 0 ? ` (${selectedPayouts.length})` : ""}`,
            icon: <TrashBinMinimalisticIcon size={15} aria-hidden="true" />,
            tone: "destructive",
            disabled: selectedPayouts.length === 0 || bulkPending,
            onSelect: () => setBulkConfirmOpen(true),
          },
        ]}
      />

      <Dialog open={bulkConfirmOpen} onOpenChange={setBulkConfirmOpen}>
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Cancel selected requests?</DialogTitle>
            <DialogDescription>
              {selectedPayouts.length} request{selectedPayouts.length === 1 ? "" : "s"} will be
              cancelled and the reserve released.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBulkConfirmOpen(false)}>
              Keep requests
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={bulkPending}
              onClick={() => void submitBulkCancel()}
            >
              {bulkPending ? "Cancelling…" : "Cancel requests"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={destinationOpen}
        onOpenChange={(open) => {
          setDestinationOpen(open);
          if (!open) {
            setActionError(null);
            setValidationError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>
              {destination ? "Replace destination" : "Set destination"}
            </DialogTitle>
            <DialogDescription>60-character Qubic identity.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitDestination} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="payout-address">Qubic address</Label>
              <Input
                id="payout-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                maxLength={60}
                autoComplete="off"
                spellCheck={false}
                placeholder="60 uppercase letters"
                required
              />
            </div>
            {destination ? (
              <label className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                <input
                  type="checkbox"
                  checked={confirmReplace}
                  onChange={(event) => setConfirmReplace(event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span>New address resets verification.</span>
              </label>
            ) : null}
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "destination" ? (
              <ApiFailureNote failure={actionError} title="Destination not saved" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDestinationOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "destination"}>
                {pending === "destination" ? "Saving…" : "Save destination"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={requestOpen}
        onOpenChange={(open) => {
          setRequestOpen(open);
          if (!open) {
            setActionError(null);
            setValidationError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Request payout</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitRequest} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="payout-amount">Amount in QU</Label>
              <Input
                id="payout-amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                inputMode="numeric"
                pattern="[1-9][0-9]*"
                placeholder="0"
                required
              />
              {balance ? (
                <p className="pixel-inline-note">Available: {formatQu(balance.available)}</p>
              ) : null}
            </div>
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "request" ? (
              <ApiFailureNote failure={actionError} title="Payout not requested" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "request"}>
                {pending === "request" ? "Requesting…" : "Request payout"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
            setActionError(null);
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {cancelTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Cancel this request?</DialogTitle>
                <DialogDescription>
                  {formatQu(cancelTarget.amount)} returns to the balance.
                </DialogDescription>
              </DialogHeader>
              {actionError?.intent === "cancel" ? (
                <ApiFailureNote failure={actionError} title="Request not cancelled" />
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>
                  Keep request
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending === "cancel"}
                  onClick={submitCancel}
                >
                  {pending === "cancel" ? "Cancelling…" : "Cancel request"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
