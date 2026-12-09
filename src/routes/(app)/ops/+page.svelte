<script lang="ts">
import type { SubmitFunction } from '@sveltejs/kit';
import { renderComponent } from '@tanstack/svelte-table';
import { toast } from 'svelte-sonner';
import { enhance } from '$app/forms';
import { goto } from '$app/navigation';
import { columnHelper, DataTable, type DataTableColumn } from '$lib/components/data-table/index.js';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '$lib/components/ui/dialog/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';
import { formatInteger, formatQu, formatStatus, shortValue } from '$lib/features/ledger/format.js';
import PayoutStatusBadge from '$lib/features/ledger/PayoutStatusBadge.svelte';
import type {
  Allocation,
  AuditEvent,
  FormFailure,
  OpsActionIntent,
  OpsActionResult,
  Payout,
  Settlement,
} from '$lib/features/ledger/types.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatTimestamp } from '$lib/features/miner/format';
import AdminOverview from '$lib/features/ops/AdminOverview.svelte';
import AdminPayoutActions from '$lib/features/ops/AdminPayoutActions.svelte';
import IntegrityPanel from '$lib/features/ops/IntegrityPanel.svelte';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

const payoutStatuses = ['requested', 'approved', 'paid', 'cancelled'];

let importOpen = $state(false);
let distributeOpen = $state(false);
let verifyOpen = $state(false);
let approveTarget = $state<Payout | null>(null);
let paidTarget = $state<Payout | null>(null);
let cancelTarget = $state<Payout | null>(null);
let pending = $state<OpsActionIntent | null>(null);
let actionError = $state<FormFailure | null>(null);

const epochWindow = $derived(data.epochDetail?.window ?? null);

function resetError(): void {
  actionError = null;
}

function invalidResponse(intent: OpsActionIntent): FormFailure {
  return {
    ok: false,
    intent,
    error: 'The action returned a response this page could not read. Reload and try again.',
    code: 'invalid_action_response',
    status: 500,
    requestId: null,
    retryAfterSeconds: null,
  };
}

const submit: SubmitFunction = ({ formData }) => {
  const raw = formData.get('intent');
  const intent: OpsActionIntent =
    raw === 'import-settlement' ||
    raw === 'distribute' ||
    raw === 'approve' ||
    raw === 'paid' ||
    raw === 'cancel' ||
    raw === 'verify-destination'
      ? raw
      : 'distribute';

  pending = intent;
  resetError();

  return async ({ result, update }) => {
    try {
      if (result.type === 'redirect') {
        await goto(result.location);
        return;
      }

      if (result.type === 'error') {
        actionError = {
          ok: false,
          intent,
          error: 'The request failed before the pool answered. Try again.',
          code: `http_${result.status ?? 500}`,
          status: result.status ?? 500,
          requestId: null,
          retryAfterSeconds: null,
        };
        return;
      }

      if (
        result.type === 'failure' ||
        !result.data ||
        (result.data as OpsActionResult).ok !== true
      ) {
        const payload = result.data as OpsActionResult | undefined;
        actionError = payload && payload.ok === false ? payload : invalidResponse(intent);
        return;
      }

      if (intent === 'import-settlement') importOpen = false;
      if (intent === 'distribute') distributeOpen = false;
      if (intent === 'verify-destination') verifyOpen = false;
      if (intent === 'approve') approveTarget = null;
      if (intent === 'paid') paidTarget = null;
      if (intent === 'cancel') cancelTarget = null;
      resetError();
      toast.success((result.data as { message: string }).message);
      await update({ reset: false });
    } finally {
      pending = null;
    }
  };
};

const payoutColumn = columnHelper<Payout>();

const payoutColumns: DataTableColumn<Payout>[] = [
  payoutColumn.display({
    id: 'requested',
    header: 'Requested',
    cell: (ctx) => formatTimestamp(ctx.row.original.requestedAt),
  }),
  payoutColumn.display({
    id: 'user',
    header: 'User',
    cell: (ctx) => shortValue(ctx.row.original.userId, 6),
  }),
  payoutColumn.display({
    id: 'amount',
    header: 'Amount',
    cell: (ctx) => formatQu(ctx.row.original.amount),
  }),
  payoutColumn.display({
    id: 'status',
    header: 'Status',
    cell: (ctx) => renderComponent(PayoutStatusBadge, { status: ctx.row.original.status }),
  }),
  payoutColumn.display({
    id: 'destination',
    header: 'Destination',
    cell: (ctx) => shortValue(ctx.row.original.address, 8),
  }),
  payoutColumn.display({
    id: 'reference',
    header: 'Transfer reference',
    cell: (ctx) => ctx.row.original.txReference ?? 'Not recorded',
  }),
  payoutColumn.display({
    id: 'actions',
    header: '',
    cell: (ctx) =>
      renderComponent(AdminPayoutActions, {
        payout: ctx.row.original,
        onApprove: (payout: Payout) => {
          resetError();
          approveTarget = payout;
        },
        onMarkPaid: (payout: Payout) => {
          resetError();
          paidTarget = payout;
        },
        onCancel: (payout: Payout) => {
          resetError();
          cancelTarget = payout;
        },
      }),
  }),
];

const settlementColumn = columnHelper<Settlement>();

const settlementColumns: DataTableColumn<Settlement>[] = [
  settlementColumn.display({
    id: 'scope',
    header: 'Scope',
    cell: (ctx) => ctx.row.original.scope,
  }),
  settlementColumn.display({
    id: 'identity',
    header: 'Identity',
    cell: (ctx) =>
      ctx.row.original.identity ? shortValue(ctx.row.original.identity, 8) : 'Epoch total',
  }),
  settlementColumn.display({
    id: 'amount',
    header: 'Amount',
    cell: (ctx) => formatQu(ctx.row.original.amount),
  }),
  settlementColumn.display({
    id: 'fee',
    header: 'Fee',
    cell: (ctx) => `${ctx.row.original.feeBps} bps`,
  }),
  settlementColumn.display({
    id: 'source',
    header: 'Source',
    cell: (ctx) => shortValue(ctx.row.original.source, 10),
  }),
  settlementColumn.display({
    id: 'reference',
    header: 'Reference',
    cell: (ctx) => shortValue(ctx.row.original.reference, 10),
  }),
  settlementColumn.display({
    id: 'status',
    header: 'Status',
    cell: (ctx) => ctx.row.original.status,
  }),
];

const allocationColumn = columnHelper<Allocation>();

const allocationColumns: DataTableColumn<Allocation>[] = [
  allocationColumn.display({
    id: 'user',
    header: 'User',
    cell: (ctx) => shortValue(ctx.row.original.userId, 6),
  }),
  allocationColumn.display({
    id: 'mode',
    header: 'Mode',
    cell: (ctx) => ctx.row.original.mode,
  }),
  allocationColumn.display({
    id: 'weight',
    header: 'Weight',
    cell: (ctx) => formatInteger(ctx.row.original.weight),
  }),
  allocationColumn.display({
    id: 'gross',
    header: 'Gross',
    cell: (ctx) => formatQu(ctx.row.original.gross),
  }),
  allocationColumn.display({
    id: 'fee',
    header: 'Fee',
    cell: (ctx) => formatQu(ctx.row.original.fee),
  }),
  allocationColumn.display({
    id: 'net',
    header: 'Net',
    cell: (ctx) => formatQu(ctx.row.original.net),
  }),
];

const auditColumn = columnHelper<AuditEvent>();

const auditColumns: DataTableColumn<AuditEvent>[] = [
  auditColumn.display({
    id: 'createdAt',
    header: 'Time',
    cell: (ctx) => formatTimestamp(ctx.row.original.createdAt),
  }),
  auditColumn.display({
    id: 'actor',
    header: 'Actor',
    cell: (ctx) => `${ctx.row.original.actorType} ${shortValue(ctx.row.original.actorId, 6)}`,
  }),
  auditColumn.display({
    id: 'action',
    header: 'Action',
    cell: (ctx) => ctx.row.original.action,
  }),
  auditColumn.display({
    id: 'target',
    header: 'Target',
    cell: (ctx) => `${ctx.row.original.targetType} ${shortValue(ctx.row.original.targetId, 6)}`,
  }),
  auditColumn.display({
    id: 'request',
    header: 'Request',
    cell: (ctx) => ctx.row.original.requestId ?? 'Not recorded',
  }),
];
</script>

<svelte:head>
	<title>Operations · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet emptyPayouts()}
	<p class="text-sm text-muted-foreground">No payout request matches this filter.</p>
{/snippet}

{#snippet emptySettlements()}
	<p class="text-sm text-muted-foreground">No settlement line is recorded for this epoch.</p>
{/snippet}

{#snippet emptyAllocations()}
	<p class="text-sm text-muted-foreground">No distribution allocation exists for this epoch.</p>
{/snippet}

{#snippet emptyAudit()}
	<p class="text-sm text-muted-foreground">No audit event matches this filter.</p>
{/snippet}

<PageHeader
	title="Operations"
	description="Pool totals, settlement imports, payout decisions, and the ledger audit. Admin access only."
>
	<Button variant="outline" onclick={() => { resetError(); importOpen = true; }}>
		Import settlement
	</Button>
	<Button variant="outline" onclick={() => { resetError(); distributeOpen = true; }}>
		Distribute epoch
	</Button>
</PageHeader>

<div class="mt-8">
	<AdminOverview overview={data.overview} fetchedAt={data.fetchedAt} />
</div>

<div class="mt-10 border-t border-border pt-6">
	<IntegrityPanel integrity={data.integrity} error={data.integrityError} />
</div>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="epoch-detail">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 id="epoch-detail" class="text-sm font-medium text-foreground">Epoch and settlement</h2>
			<p class="mt-1 max-w-2xl text-sm text-muted-foreground">
				Revenue is imported from an external statement. An epoch uses either one total row or
				one row per identity, never both.
			</p>
		</div>
		<form method="GET" action="/ops#epoch-detail" class="flex items-end gap-2">
			{#if data.payoutStatus}
				<input type="hidden" name="status" value={data.payoutStatus} />
			{/if}
			{#if data.auditAction}
				<input type="hidden" name="action" value={data.auditAction} />
			{/if}
			<div class="space-y-1">
				<Label for="epoch-lookup">Revenue epoch</Label>
				<Input
					id="epoch-lookup"
					name="epoch"
					value={data.epochQueryRaw ?? ''}
					inputmode="numeric"
					pattern="[0-9]*"
					class="h-9 w-28"
					placeholder="Epoch"
				/>
			</div>
			<Button type="submit" variant="outline" size="sm">Load epoch</Button>
		</form>
	</div>

	{#if data.epochInputError}
		<p class="mt-3 text-sm text-destructive">{data.epochInputError}</p>
	{/if}
	{#if data.epochError}
		<div class="mt-3">
			<ApiFailureNote failure={data.epochError} title="Epoch detail unavailable" />
		</div>
	{/if}
	{#if data.epochMissing}
		<p class="mt-3 text-sm text-muted-foreground">
			No accounting window exists for that epoch. Import a settlement first.
		</p>
	{:else if data.epochDetail}
		<div class="mt-4 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
			<div>
				<div class="flex flex-wrap items-baseline justify-between gap-3">
					<h3 class="text-sm font-medium text-foreground">Window {epochWindow?.revenueEpoch}</h3>
					{#if epochWindow}
						<Badge variant={epochWindow.status === 'settled' ? 'default' : 'outline'}>
							{formatStatus(epochWindow.status)}
						</Badge>
					{/if}
				</div>
				{#if epochWindow}
					<dl class="mt-3 divide-y divide-border border-y border-border text-sm">
						<div class="flex items-baseline justify-between gap-6 py-2.5">
							<dt class="text-muted-foreground">Work epoch</dt>
							<dd class="text-right text-foreground">{epochWindow.workEpoch}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-6 py-2.5">
							<dt class="text-muted-foreground">Window epochs</dt>
							<dd class="text-right text-foreground">{epochWindow.windowEpochs}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-6 py-2.5">
							<dt class="text-muted-foreground">Fee</dt>
							<dd class="text-right text-foreground">{epochWindow.feeBps} bps</dd>
						</div>
						<div class="flex items-baseline justify-between gap-6 py-2.5">
							<dt class="text-muted-foreground">Settled</dt>
							<dd class="text-right text-foreground">{formatTimestamp(epochWindow.settledAt)}</dd>
						</div>
						<div class="py-2.5">
							<dt class="text-muted-foreground">Weights hash</dt>
							<dd class="mt-1 font-mono text-xs break-all text-foreground">
								{epochWindow.weightsHash ?? 'Not frozen'}
							</dd>
						</div>
					</dl>
				{/if}
			</div>

			<div>
				<h3 class="text-sm font-medium text-foreground">Imported settlements</h3>
				<div class="mt-3">
					<DataTable
						data={data.epochDetail.settlements}
						columns={settlementColumns}
						label="Imported settlements"
						empty={emptySettlements}
						dense
					/>
				</div>

				<h3 class="mt-6 text-sm font-medium text-foreground">Allocations</h3>
				<div class="mt-3">
					<DataTable
						data={data.epochDetail.allocations}
						columns={allocationColumns}
						label="Epoch allocations"
						empty={emptyAllocations}
						dense
					/>
				</div>
			</div>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="admin-payouts">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 id="admin-payouts" class="text-sm font-medium text-foreground">Payout approvals</h2>
			<p class="mt-1 max-w-2xl text-sm text-muted-foreground">
				Approve a request, then mark it paid only after an external transfer reference exists.
			</p>
		</div>
		<div class="flex flex-wrap items-end gap-2">
			<Button variant="outline" onclick={() => { resetError(); verifyOpen = true; }}>
				Verify destination
			</Button>
			<form method="GET" action="/ops#admin-payouts" class="flex items-end gap-2">
				{#if data.epochQueryRaw}
					<input type="hidden" name="epoch" value={data.epochQueryRaw} />
				{/if}
				{#if data.auditAction}
					<input type="hidden" name="action" value={data.auditAction} />
				{/if}
				<div class="space-y-1">
					<Label for="payout-status">Status</Label>
					<select
						id="payout-status"
						name="status"
						class="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
					>
						<option value="" selected={data.payoutStatus === null}>All</option>
						{#each payoutStatuses as status (status)}
							<option value={status} selected={data.payoutStatus === status}>{status}</option>
						{/each}
					</select>
				</div>
				<Button type="submit" variant="outline" size="sm">Filter</Button>
			</form>
		</div>
	</div>

	{#if data.adminPayoutsError}
		<div class="mt-3">
			<ApiFailureNote failure={data.adminPayoutsError} title="Payout queue unavailable" />
		</div>
	{:else}
		<div class="mt-3">
			<DataTable
				data={data.adminPayouts}
				columns={payoutColumns}
				label="Payout approval queue"
				empty={emptyPayouts}
				dense
			/>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="ledger-audit">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 id="ledger-audit" class="text-sm font-medium text-foreground">Ledger audit</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				Append-only events for accounting and payout changes.
			</p>
		</div>
		<form method="GET" action="/ops#ledger-audit" class="flex items-end gap-2">
			{#if data.epochQueryRaw}
				<input type="hidden" name="epoch" value={data.epochQueryRaw} />
			{/if}
			{#if data.payoutStatus}
				<input type="hidden" name="status" value={data.payoutStatus} />
			{/if}
			<div class="space-y-1">
				<Label for="audit-action">Action</Label>
				<Input
					id="audit-action"
					name="action"
					value={data.auditAction ?? ''}
					class="h-9 w-44"
					placeholder="payout.paid"
				/>
			</div>
			<Button type="submit" variant="outline" size="sm">Filter</Button>
		</form>
	</div>

	{#if data.auditError}
		<div class="mt-3">
			<ApiFailureNote failure={data.auditError} title="Audit events unavailable" />
		</div>
	{:else}
		<div class="mt-3">
			<DataTable
				data={data.audit}
				columns={auditColumns}
				label="Ledger audit events"
				empty={emptyAudit}
				dense
			/>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-label="Settlement boundary">
	<p class="max-w-2xl text-sm leading-relaxed text-muted-foreground">
		The provider has no earnings or transfer API. Revenue is recognized only from an imported
		external statement. A payout is marked paid only with a real external transfer reference.
		This console does not fabricate revenue, approval, or paid status.
	</p>
</section>

<Dialog
	bind:open={importOpen}
	onOpenChange={(open) => {
		if (!open) {
			importOpen = false;
			resetError();
		}
	}}
>
	<DialogContent class="max-w-2xl">
		<DialogHeader>
			<DialogTitle>Import a settlement statement</DialogTitle>
			<DialogDescription>
				Record externally settled revenue for one revenue epoch. The source and reference are
				required.
			</DialogDescription>
		</DialogHeader>
		<form
			method="POST"
			action="?/import-settlement"
			use:enhance={submit}
			class="grid gap-4 sm:grid-cols-2"
		>
			<input type="hidden" name="intent" value="import-settlement" />
			<div class="space-y-2">
				<Label for="settlement-revenue-epoch">Revenue epoch</Label>
				<Input id="settlement-revenue-epoch" name="revenueEpoch" inputmode="numeric" pattern="[0-9]*" required />
			</div>
			<div class="space-y-2">
				<Label for="settlement-work-epoch">Work epoch</Label>
				<Input id="settlement-work-epoch" name="workEpoch" inputmode="numeric" pattern="[0-9]*" required />
			</div>
			<div class="space-y-2">
				<Label for="settlement-scope">Scope</Label>
				<select
					id="settlement-scope"
					name="scope"
					class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
				>
					<option value="epoch">Epoch total</option>
					<option value="identity">Per identity</option>
				</select>
			</div>
			<div class="space-y-2">
				<Label for="settlement-identity">Identity</Label>
				<Input
					id="settlement-identity"
					name="identity"
					autocomplete="off"
					placeholder="Required for identity scope"
					maxlength={128}
				/>
			</div>
			<div class="space-y-2">
				<Label for="settlement-amount">Amount in QU</Label>
				<Input id="settlement-amount" name="amount" inputmode="numeric" pattern="[1-9][0-9]*" required />
			</div>
			<div class="space-y-2">
				<Label for="settlement-fee">Fee in bps</Label>
				<Input id="settlement-fee" name="feeBps" inputmode="numeric" pattern="[0-9]*" />
			</div>
			<div class="space-y-2">
				<Label for="settlement-source">Source</Label>
				<Input id="settlement-source" name="source" maxlength={200} required />
			</div>
			<div class="space-y-2">
				<Label for="settlement-reference">Statement reference</Label>
				<Input id="settlement-reference" name="reference" maxlength={200} required />
			</div>
			<div class="space-y-2">
				<Label for="settlement-window">Window epochs</Label>
				<Input
					id="settlement-window"
					name="windowEpochs"
					inputmode="numeric"
					pattern="[0-9]*"
					placeholder="1"
				/>
			</div>
			{#if actionError?.intent === 'import-settlement'}
				<div class="sm:col-span-2">
					<ApiFailureNote failure={actionError} title="Settlement not recorded" />
				</div>
			{/if}
			<DialogFooter class="sm:col-span-2">
				<Button type="button" variant="outline" onclick={() => (importOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'import-settlement'}>
					{pending === 'import-settlement' ? 'Recording…' : 'Record settlement'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	bind:open={distributeOpen}
	onOpenChange={(open) => {
		if (!open) {
			distributeOpen = false;
			resetError();
		}
	}}
>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>Distribute a revenue epoch</DialogTitle>
			<DialogDescription>
				The first run freezes the confirmed credit set and stores the allocation. Re-running
				returns the same distribution.
			</DialogDescription>
		</DialogHeader>
		<form method="POST" action="?/distribute" use:enhance={submit} class="space-y-4">
			<input type="hidden" name="intent" value="distribute" />
			<div class="space-y-2">
				<Label for="distribute-epoch">Revenue epoch</Label>
				<Input
					id="distribute-epoch"
					name="epoch"
					value={epochWindow?.revenueEpoch ?? data.epochQueryRaw ?? ''}
					inputmode="numeric"
					pattern="[0-9]*"
					required
				/>
			</div>
			{#if actionError?.intent === 'distribute'}
				<ApiFailureNote failure={actionError} title="Epoch not distributed" />
			{/if}
			<DialogFooter>
				<Button type="button" variant="outline" onclick={() => (distributeOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'distribute'}>
					{pending === 'distribute' ? 'Distributing…' : 'Distribute epoch'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	open={verifyOpen}
	onOpenChange={(open) => {
		if (!open) {
			verifyOpen = false;
			resetError();
		}
	}}
>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>Verify a payout destination</DialogTitle>
			<DialogDescription>
				Confirm the Qubic identity registered by an account. Changing the address resets it to
				unverified.
			</DialogDescription>
		</DialogHeader>
		<form method="POST" action="?/verify-destination" use:enhance={submit} class="space-y-4">
			<input type="hidden" name="intent" value="verify-destination" />
			<div class="space-y-2">
				<Label for="verify-user">Account user ID</Label>
				<Input id="verify-user" name="userId" autocomplete="off" maxlength={128} required />
			</div>
			{#if actionError?.intent === 'verify-destination'}
				<ApiFailureNote failure={actionError} title="Destination not verified" />
			{/if}
			<DialogFooter>
				<Button type="button" variant="outline" onclick={() => (verifyOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'verify-destination'}>
					{pending === 'verify-destination' ? 'Verifying…' : 'Verify destination'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	open={approveTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			approveTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if approveTarget}
			<DialogHeader>
				<DialogTitle>Approve this payout?</DialogTitle>
				<DialogDescription>
					{formatQu(approveTarget.amount)} to {shortValue(approveTarget.address, 8)}. Approval
					does not move funds.
				</DialogDescription>
			</DialogHeader>
			{#if actionError?.intent === 'approve'}
				<ApiFailureNote failure={actionError} title="Payout not approved" />
			{/if}
			<form method="POST" action="?/approve" use:enhance={submit}>
				<input type="hidden" name="intent" value="approve" />
				<input type="hidden" name="payoutId" value={approveTarget.id} />
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (approveTarget = null)}>
						Keep request
					</Button>
					<Button type="submit" disabled={pending === 'approve'}>
						{pending === 'approve' ? 'Approving…' : 'Approve payout'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>

<Dialog
	open={paidTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			paidTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if paidTarget}
			<DialogHeader>
				<DialogTitle>Mark this payout paid</DialogTitle>
				<DialogDescription>
					Enter the external transfer reference. The ledger refuses a paid state without one.
				</DialogDescription>
			</DialogHeader>
			<form method="POST" action="?/paid" use:enhance={submit} class="space-y-4">
				<input type="hidden" name="intent" value="paid" />
				<input type="hidden" name="payoutId" value={paidTarget.id} />
				<div class="space-y-2">
					<Label for="tx-reference">Transfer reference</Label>
					<Input
						id="tx-reference"
						name="txReference"
						pattern={'[A-Za-z0-9][A-Za-z0-9:._-]{7,127}'}
						placeholder="External transaction reference"
						required
					/>
				</div>
				{#if actionError?.intent === 'paid'}
					<ApiFailureNote failure={actionError} title="Payout not marked paid" />
				{/if}
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (paidTarget = null)}>
						Cancel
					</Button>
					<Button type="submit" disabled={pending === 'paid'}>
						{pending === 'paid' ? 'Saving…' : 'Mark paid'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>

<Dialog
	open={cancelTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			cancelTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if cancelTarget}
			<DialogHeader>
				<DialogTitle>Cancel this payout?</DialogTitle>
				<DialogDescription>
					{formatQu(cancelTarget.amount)} returns to the payable balance. A paid request cannot
					be cancelled.
				</DialogDescription>
			</DialogHeader>
			{#if actionError?.intent === 'cancel'}
				<ApiFailureNote failure={actionError} title="Payout not cancelled" />
			{/if}
			<form method="POST" action="?/cancel" use:enhance={submit}>
				<input type="hidden" name="intent" value="cancel" />
				<input type="hidden" name="payoutId" value={cancelTarget.id} />
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (cancelTarget = null)}>
						Keep request
					</Button>
					<Button type="submit" variant="destructive" disabled={pending === 'cancel'}>
						{pending === 'cancel' ? 'Cancelling…' : 'Cancel payout'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>
