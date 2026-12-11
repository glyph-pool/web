"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "@/lib/toast";
import {
  DownloadIcon,
  GraphIcon,
  UserIcon,
} from "@solar-icons/react/outline";

import {
  HudPanel,
  HudToolbar,
  PixelPageHeader,
  StatusBadge,
} from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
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

import { formatInteger, formatQu, shortValue } from "../ledger/format";
import {
  parseDestinationResponse,
  parseDistributionResult,
  parsePayoutResponse,
  parseSettlementResponse,
} from "../ledger/parsers";
import type { AuditEvent, EpochDetail, IntegrityReport, Payout } from "../ledger/types";
import {
  validateEpoch,
  validatePayoutId,
  validateSettlementForm,
  validateTxReference,
} from "../ledger/validation";
import { ApiFailureNote } from "../miner/api-failure-note";
import { poolMutation } from "../miner/api-client";
import type { ApiFailure } from "../miner/types";
import { formatUtc, formatUptime, type OpsOverview } from "./overview";
import { OpsSectionNav } from "./ops-section-nav";
import {
  AdminPayoutTable,
  AllocationTable,
  AuditTable,
  IntegrityTable,
  RecentUsersTable,
  SettlementTable,
} from "./ops-tables";

type OpsIntent =
  | "import-settlement"
  | "distribute"
  | "approve"
  | "paid"
  | "cancel"
  | "verify-destination";
type ActionError = ApiFailure & { intent: OpsIntent };

export type OpsViewProps = {
  overview: OpsOverview | null;
  overviewError: ApiFailure | null;
  fetchedAt: string;
  integrity: IntegrityReport | null;
  integrityError: ApiFailure | null;
  audit: AuditEvent[];
  auditError: ApiFailure | null;
  adminPayouts: Payout[];
  adminPayoutsError: ApiFailure | null;
  payoutStatus: string | null;
  auditAction: string | null;
  epochQueryRaw: string | null;
  epochInputError: string | null;
  epochDetail: EpochDetail | null;
  epochError: ApiFailure | null;
  epochMissing: boolean;
};

function configured(value: boolean | null): string {
  if (value === null) return "Not reported";
  return value ? "Configured" : "Not configured";
}

export function OpsView(props: OpsViewProps) {
  const {
    overview,
    overviewError,
    fetchedAt,
    integrity,
    integrityError,
    audit,
    auditError,
    adminPayouts,
    adminPayoutsError,
    payoutStatus,
    auditAction,
    epochQueryRaw,
    epochInputError,
    epochDetail,
    epochError,
    epochMissing,
  } = props;
  const router = useRouter();

  const [importOpen, setImportOpen] = useState(false);
  const [distributeOpen, setDistributeOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<Payout | null>(null);
  const [paidTarget, setPaidTarget] = useState<Payout | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Payout | null>(null);
  const [distributeEpoch, setDistributeEpoch] = useState("");
  const [txReference, setTxReference] = useState("");
  const [verifyUserId, setVerifyUserId] = useState("");
  const [pending, setPending] = useState<OpsIntent | null>(null);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const epochWindow = epochDetail?.window ?? null;
  const balanced =
    integrity !== null && integrity.unbalanced.length === 0 && integrity.duplicateKeys === 0;

  function resetFeedback(): void {
    setActionError(null);
    setValidationError(null);
  }

  function openImport(): void {
    resetFeedback();
    setImportOpen(true);
  }

  function openDistribute(): void {
    resetFeedback();
    setDistributeEpoch(
      epochWindow ? String(epochWindow.revenueEpoch) : (epochQueryRaw ?? ""),
    );
    setDistributeOpen(true);
  }

  function openVerify(): void {
    resetFeedback();
    setVerifyUserId("");
    setVerifyOpen(true);
  }

  const openApprove = useCallback((payout: Payout) => {
    resetFeedback();
    setApproveTarget(payout);
  }, []);
  const openPaid = useCallback((payout: Payout) => {
    resetFeedback();
    setTxReference("");
    setPaidTarget(payout);
  }, []);
  const openCancel = useCallback((payout: Payout) => {
    resetFeedback();
    setCancelTarget(payout);
  }, []);

  async function submitImport(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const input = validateSettlementForm(new FormData(event.currentTarget));
    if (!input.ok) {
      setValidationError(input.error);
      return;
    }
    setValidationError(null);
    setPending("import-settlement");
    setActionError(null);
    const result = await poolMutation("/api/v1/admin/accounting/settlements", {
      method: "POST",
      body: input.value,
      parse: parseSettlementResponse,
    });
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "import-settlement" });
      return;
    }
    setImportOpen(false);
    toast.success(
      `Settlement recorded for epoch ${result.data.revenueEpoch} (${formatQu(result.data.amount)}).`,
    );
    router.refresh();
  }

  async function submitDistribute(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const epoch = validateEpoch(distributeEpoch);
    if (!epoch.ok) {
      setValidationError(epoch.error);
      return;
    }
    setValidationError(null);
    setPending("distribute");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/admin/accounting/epochs/${epoch.value}/distribute`,
      { method: "POST", parse: parseDistributionResult },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "distribute" });
      return;
    }
    setDistributeOpen(false);
    toast.success(`Epoch ${result.data.revenueEpoch} distributed.`);
    router.refresh();
  }

  async function submitVerify(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const userId = verifyUserId.trim();
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(userId)) {
      setValidationError("Enter the account user ID to verify.");
      return;
    }
    setValidationError(null);
    setPending("verify-destination");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/admin/payout-destinations/${encodeURIComponent(userId)}/verify`,
      { method: "POST", parse: parseDestinationResponse },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "verify-destination" });
      return;
    }
    setVerifyOpen(false);
    toast.success(`Destination verified for ${userId}.`);
    router.refresh();
  }

  async function submitApprove(): Promise<void> {
    if (!approveTarget) return;
    const payoutId = validatePayoutId(approveTarget.id);
    if (!payoutId.ok) {
      setValidationError(payoutId.error);
      return;
    }
    setPending("approve");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/admin/payouts/${encodeURIComponent(payoutId.value)}/approve`,
      { method: "POST", parse: parsePayoutResponse },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "approve" });
      return;
    }
    setApproveTarget(null);
    toast.success(`Payout ${result.data.id} approved.`);
    router.refresh();
  }

  async function submitPaid(): Promise<void> {
    if (!paidTarget) return;
    const payoutId = validatePayoutId(paidTarget.id);
    if (!payoutId.ok) {
      setValidationError(payoutId.error);
      return;
    }
    const reference = validateTxReference(txReference);
    if (!reference.ok) {
      setValidationError(reference.error);
      return;
    }
    setValidationError(null);
    setPending("paid");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/admin/payouts/${encodeURIComponent(payoutId.value)}/paid`,
      {
        method: "POST",
        body: { txReference: reference.value },
        parse: parsePayoutResponse,
      },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "paid" });
      return;
    }
    setPaidTarget(null);
    toast.success(`Payout ${result.data.id} marked paid.`);
    router.refresh();
  }

  async function submitCancel(): Promise<void> {
    if (!cancelTarget) return;
    const payoutId = validatePayoutId(cancelTarget.id);
    if (!payoutId.ok) {
      setValidationError(payoutId.error);
      return;
    }
    setPending("cancel");
    setActionError(null);
    const result = await poolMutation(
      `/api/v1/admin/payouts/${encodeURIComponent(payoutId.value)}/cancel`,
      { method: "POST", parse: parsePayoutResponse },
    );
    setPending(null);
    if (!result.ok) {
      setActionError({ ...result.failure, intent: "cancel" });
      return;
    }
    setCancelTarget(null);
    toast.success(`Payout ${result.data.id} cancelled.`);
    router.refresh();
  }

  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Operations"
        actions={
          <>
            <OpsSectionNav active="/ops" />
            <Button variant="outline" onClick={openImport}>
              <DownloadIcon size={16} aria-hidden="true" />
              Import settlement
            </Button>
            <Button variant="outline" onClick={openDistribute}>
              <GraphIcon size={16} aria-hidden="true" />
              Distribute epoch
            </Button>
          </>
        }
      />

      <HudPanel
        title="Pool"
        id="pool-overview"
        action={<StatusBadge tone="idle">{formatUtc(fetchedAt)}</StatusBadge>}
      >
        {overviewError ? (
          <ApiFailureNote failure={overviewError} title="Pool overview unavailable" />
        ) : !overview ? (
          <p className="pixel-inline-note">Overview not reported.</p>
        ) : (
          <dl className="pixel-facts">
            <div className="pixel-kv-row">
              <dt>Accounts</dt>
              <dd className="pixel-num">{formatInteger(String(overview.users.total))}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Admins</dt>
              <dd className="pixel-num">{formatInteger(String(overview.users.admins))}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Banned</dt>
              <dd className="pixel-num">{formatInteger(String(overview.users.banned))}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Active sessions</dt>
              <dd className="pixel-num">{formatInteger(String(overview.sessions.active))}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Miner profiles</dt>
              <dd className="pixel-num">{formatInteger(String(overview.miners.profiles))}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Uptime</dt>
              <dd className="pixel-num">{formatUptime(overview.system.uptimeSeconds)}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Environment</dt>
              <dd>{overview.system.environment ?? "Not reported"}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Version</dt>
              <dd className="pixel-num">{overview.system.version ?? "Not reported"}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Provider</dt>
              <dd>{configured(overview.system.providerConfigured)}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Scorer</dt>
              <dd>{configured(overview.system.scorerConfigured)}</dd>
            </div>
            <div className="pixel-kv-row">
              <dt>Turnstile</dt>
              <dd>{configured(overview.system.turnstileConfigured)}</dd>
            </div>
          </dl>
        )}
      </HudPanel>

      {!overviewError && overview?.recentUsers ? (
        <section aria-labelledby="recent-accounts">
          <div className="pixel-block-head">
            <h2 id="recent-accounts" className="pixel-section-title">
              Recent accounts
            </h2>
            <RefreshButton />
          </div>
          <RecentUsersTable users={overview.recentUsers} />
        </section>
      ) : null}

      <section aria-labelledby="ledger-integrity">
        <HudPanel
          title="Ledger"
          id="ledger-integrity"
          action={
            integrity ? (
              <StatusBadge tone={balanced ? "ok" : "bad"}>
                {balanced ? "Balanced" : "Attention"}
              </StatusBadge>
            ) : null
          }
        >
          {integrityError ? (
            <ApiFailureNote failure={integrityError} title="Integrity report unavailable" />
          ) : !integrity ? (
            <p className="pixel-inline-note">Integrity report not reported.</p>
          ) : (
            <dl className="pixel-facts">
              <div className="pixel-kv-row">
                <dt>Transactions</dt>
                <dd className="pixel-num">{formatInteger(String(integrity.transactions))}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Unbalanced</dt>
                <dd className="pixel-num">{formatInteger(String(integrity.unbalanced.length))}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Duplicate keys</dt>
                <dd className="pixel-num">{formatInteger(String(integrity.duplicateKeys))}</dd>
              </div>
            </dl>
          )}
        </HudPanel>
        {integrity && integrity.unbalanced.length > 0 ? (
          <div className="mt-4">
            <IntegrityTable rows={integrity.unbalanced} />
          </div>
        ) : null}
      </section>

      <HudPanel
        title="Epoch"
        id="epoch-detail"
        toolbar={
          <HudToolbar>
            <form
              method="get"
              action="/ops#epoch-detail"
              className="flex flex-wrap items-end gap-3"
            >
              {payoutStatus ? <input type="hidden" name="status" value={payoutStatus} /> : null}
              {auditAction ? <input type="hidden" name="action" value={auditAction} /> : null}
              <div className="space-y-1.5">
                <Label htmlFor="epoch-lookup">Revenue epoch</Label>
                <Input
                  id="epoch-lookup"
                  name="epoch"
                  defaultValue={epochQueryRaw ?? ""}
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
            <div className="pb-0.5">
              <RefreshButton />
            </div>
          </HudToolbar>
        }
      >
        {epochInputError ? <p className="pixel-inline-error">{epochInputError}</p> : null}
        {epochError ? (
          <ApiFailureNote failure={epochError} title="Epoch detail unavailable" />
        ) : null}
        {epochMissing ? (
          <p className="pixel-inline-note">No window for that epoch.</p>
        ) : epochDetail && epochWindow ? (
          <div className="space-y-6">
            <dl className="pixel-facts">
              <div className="pixel-kv-row">
                <dt>Window</dt>
                <dd className="pixel-num">{epochWindow.revenueEpoch}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Work epoch</dt>
                <dd className="pixel-num">{epochWindow.workEpoch}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Window epochs</dt>
                <dd className="pixel-num">{epochWindow.windowEpochs}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Fee</dt>
                <dd className="pixel-num">{epochWindow.feeBps} bps</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Status</dt>
                <dd>{epochWindow.status}</dd>
              </div>
              <div className="pixel-kv-row">
                <dt>Settled</dt>
                <dd className="pixel-num">{formatUtc(epochWindow.settledAt)}</dd>
              </div>
              <div className="pixel-kv-row sm:col-span-2">
                <dt>Weights hash</dt>
                <dd className="pixel-num">{epochWindow.weightsHash ?? "Not frozen"}</dd>
              </div>
            </dl>
            <div>
              <div className="pixel-block-head">
                <h3 className="pixel-section-title">Settlements</h3>
              </div>
              <SettlementTable rows={epochDetail.settlements} />
            </div>
            <div>
              <div className="pixel-block-head">
                <h3 className="pixel-section-title">Allocations</h3>
              </div>
              <AllocationTable rows={epochDetail.allocations} />
            </div>
          </div>
        ) : null}
      </HudPanel>

      <section aria-labelledby="admin-payouts">
        <div className="pixel-block-head">
          <h2 id="admin-payouts" className="pixel-section-title">
            Payout approvals
          </h2>
        </div>
        {adminPayoutsError ? (
          <ApiFailureNote failure={adminPayoutsError} title="Payout queue unavailable" />
        ) : (
          <AdminPayoutTable
            rows={adminPayouts}
            payoutStatus={payoutStatus}
            epochQueryRaw={epochQueryRaw}
            auditAction={auditAction}
            onVerify={openVerify}
            onApprove={openApprove}
            onMarkPaid={openPaid}
            onCancel={openCancel}
          />
        )}
      </section>

      <section aria-labelledby="ledger-audit">
        <div className="pixel-block-head">
          <h2 id="ledger-audit" className="pixel-section-title">
            Ledger audit
          </h2>
        </div>
        {auditError ? (
          <ApiFailureNote failure={auditError} title="Audit events unavailable" />
        ) : (
          <AuditTable
            rows={audit}
            auditAction={auditAction}
            payoutStatus={payoutStatus}
            epochQueryRaw={epochQueryRaw}
          />
        )}
      </section>

      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) resetFeedback();
        }}
      >
        <DialogContent className="pixel-dialog sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Import settlement</DialogTitle>
            <DialogDescription>Source and reference are required.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitImport} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settlement-revenue-epoch">Revenue epoch</Label>
                <Input
                  id="settlement-revenue-epoch"
                  name="revenueEpoch"
                  defaultValue={epochQueryRaw ?? ""}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settlement-work-epoch">Work epoch</Label>
                <Input
                  id="settlement-work-epoch"
                  name="workEpoch"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settlement-scope">Scope</Label>
                <IconSelect
                  id="settlement-scope"
                  name="scope"
                  defaultValue="epoch"
                  options={[
                    { value: "epoch", label: "Epoch total", icon: <GraphIcon size={14} /> },
                    { value: "identity", label: "Per identity", icon: <UserIcon size={14} /> },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settlement-identity">Identity</Label>
                <Input
                  id="settlement-identity"
                  name="identity"
                  autoComplete="off"
                  placeholder="Identity scope"
                  maxLength={128}
                />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settlement-amount">Amount in QU</Label>
                <Input
                  id="settlement-amount"
                  name="amount"
                  inputMode="numeric"
                  pattern="[1-9][0-9]*"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settlement-fee">Pool fee (bps)</Label>
                <Input
                  id="settlement-fee"
                  name="feeBps"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  defaultValue="600"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="settlement-source">Source</Label>
              <Input id="settlement-source" name="source" maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settlement-reference">Reference</Label>
              <Input id="settlement-reference" name="reference" maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settlement-window">Window epochs</Label>
              <Input
                id="settlement-window"
                name="windowEpochs"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="1"
              />
            </div>
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "import-settlement" ? (
              <ApiFailureNote failure={actionError} title="Settlement not recorded" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "import-settlement"}>
                {pending === "import-settlement" ? "Recording…" : "Record settlement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={distributeOpen}
        onOpenChange={(open) => {
          setDistributeOpen(open);
          if (!open) resetFeedback();
        }}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Distribute epoch</DialogTitle>
            <DialogDescription>Freezes confirmed credit and stores the allocation.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitDistribute} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="distribute-epoch">Revenue epoch</Label>
              <Input
                id="distribute-epoch"
                value={distributeEpoch}
                onChange={(event) => setDistributeEpoch(event.target.value)}
                inputMode="numeric"
                pattern="[0-9]*"
                required
              />
            </div>
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "distribute" ? (
              <ApiFailureNote failure={actionError} title="Epoch not distributed" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDistributeOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "distribute"}>
                {pending === "distribute" ? "Distributing…" : "Distribute epoch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={verifyOpen}
        onOpenChange={(open) => {
          setVerifyOpen(open);
          if (!open) resetFeedback();
        }}
      >
        <DialogContent className="pixel-dialog">
          <DialogHeader>
            <DialogTitle>Verify destination</DialogTitle>
            <DialogDescription>Confirm the registered Qubic identity.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitVerify} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="verify-user">Account user ID</Label>
              <Input
                id="verify-user"
                value={verifyUserId}
                onChange={(event) => setVerifyUserId(event.target.value)}
                autoComplete="off"
                maxLength={128}
                required
              />
            </div>
            {validationError ? (
              <p role="alert" className="pixel-inline-error">
                {validationError}
              </p>
            ) : null}
            {actionError?.intent === "verify-destination" ? (
              <ApiFailureNote failure={actionError} title="Destination not verified" />
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVerifyOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending === "verify-destination"}>
                {pending === "verify-destination" ? "Verifying…" : "Verify destination"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={approveTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setApproveTarget(null);
            resetFeedback();
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {approveTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Approve payout?</DialogTitle>
                <DialogDescription>
                  {formatQu(approveTarget.amount)} to {shortValue(approveTarget.address, 8)}. Approval
                  does not move funds.
                </DialogDescription>
              </DialogHeader>
              {actionError?.intent === "approve" ? (
                <ApiFailureNote failure={actionError} title="Payout not approved" />
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setApproveTarget(null)}>
                  Keep request
                </Button>
                <Button type="button" disabled={pending === "approve"} onClick={submitApprove}>
                  {pending === "approve" ? "Approving…" : "Approve payout"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={paidTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPaidTarget(null);
            resetFeedback();
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {paidTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Mark payout paid</DialogTitle>
                <DialogDescription>External transfer reference required.</DialogDescription>
              </DialogHeader>
              <form onSubmit={submitPaid} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="tx-reference">Transfer reference</Label>
                  <Input
                    id="tx-reference"
                    value={txReference}
                    onChange={(event) => setTxReference(event.target.value)}
                    pattern="[A-Za-z0-9][A-Za-z0-9:._-]{7,127}"
                    placeholder="External reference"
                    required
                  />
                </div>
                {validationError ? (
                  <p role="alert" className="pixel-inline-error">
                    {validationError}
                  </p>
                ) : null}
                {actionError?.intent === "paid" ? (
                  <ApiFailureNote failure={actionError} title="Payout not marked paid" />
                ) : null}
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setPaidTarget(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={pending === "paid"}>
                    {pending === "paid" ? "Saving…" : "Mark paid"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
            resetFeedback();
          }
        }}
      >
        <DialogContent className="pixel-dialog">
          {cancelTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Cancel payout?</DialogTitle>
                <DialogDescription>
                  {formatQu(cancelTarget.amount)} returns to the balance.
                </DialogDescription>
              </DialogHeader>
              {actionError?.intent === "cancel" ? (
                <ApiFailureNote failure={actionError} title="Payout not cancelled" />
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
                  {pending === "cancel" ? "Cancelling…" : "Cancel payout"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
