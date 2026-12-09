<script lang="ts">
import type { SubmitFunction } from '@sveltejs/kit';
import { renderComponent } from '@tanstack/svelte-table';
import { toast } from 'svelte-sonner';
import { enhance } from '$app/forms';
import { goto } from '$app/navigation';
import { page } from '$app/state';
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
import ActionNote from '$lib/features/ledger/ActionNote.svelte';
import { enhanceLedgerForm } from '$lib/features/ledger/enhance.js';
import { formatInteger, formatQu, formatStatus, shortValue } from '$lib/features/ledger/format.js';
import PayoutActions from '$lib/features/ledger/PayoutActions.svelte';
import PayoutStatusBadge from '$lib/features/ledger/PayoutStatusBadge.svelte';
import type {
  Credit,
  FormFailure,
  Payout,
  PayoutActionIntent,
  PayoutActionResult,
  UserAllocation,
} from '$lib/features/ledger/types.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatTimestamp } from '$lib/features/miner/format';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

const formResult = $derived(
  (page.form ?? null) as (PayoutActionResult & { intent?: string }) | null,
);
const modeSuccess = $derived(
  formResult?.ok === true && (formResult.intent === 'mode' || formResult.intent === undefined)
    ? formResult
    : null,
);
const modeFailure = $derived(
  formResult && !formResult.ok && formResult.intent === 'mode' ? formResult : null,
);

let destinationOpen = $state(false);
let requestOpen = $state(false);
let cancelTarget = $state<Payout | null>(null);
let pending = $state<PayoutActionIntent | null>(null);
let actionError = $state<FormFailure | null>(null);

const destinationVerified = $derived(data.destination?.status === 'verified');
const availableIsZero = $derived(data.balance !== null && data.balance.available === '0');
const requestBlockedReason = $derived.by((): string | null => {
  if (data.destinationError || data.balanceError) return 'Ledger state is unavailable.';
  if (!data.destination) return 'Set a payout destination first.';
  if (!destinationVerified) return 'An operator must verify the payout destination first.';
  if (!data.balance) return 'The payable balance is not reported.';
  if (availableIsZero) return 'No payable balance is available to request.';
  return null;
});

const activeRigs = $derived(data.rigs.filter((rig) => rig.revokedAt === null));
const requestKey = $derived(data.payoutIdempotencyKey);

function invalidResponse(intent: PayoutActionIntent): FormFailure {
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

const submitDialog: SubmitFunction = ({ formData }) => {
  const raw = formData.get('intent');
  const intent: PayoutActionIntent =
    raw === 'destination' || raw === 'request' || raw === 'cancel' ? raw : 'mode';

  pending = intent;
  actionError = null;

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
        (result.data as PayoutActionResult).ok !== true
      ) {
        const payload = result.data as PayoutActionResult | undefined;
        actionError = payload && payload.ok === false ? payload : invalidResponse(intent);
        return;
      }

      if (intent === 'destination') destinationOpen = false;
      if (intent === 'request') requestOpen = false;
      if (intent === 'cancel') cancelTarget = null;
      actionError = null;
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
      renderComponent(PayoutActions, {
        payout: ctx.row.original,
        onCancel: (payout: Payout) => {
          actionError = null;
          cancelTarget = payout;
        },
      }),
  }),
];

const creditColumn = columnHelper<Credit>();

const creditColumns: DataTableColumn<Credit>[] = [
  creditColumn.display({
    id: 'identity',
    header: 'Identity',
    cell: (ctx) => ctx.row.original.identity,
  }),
  creditColumn.display({
    id: 'epoch',
    header: 'Work epoch',
    cell: (ctx) => String(ctx.row.original.workEpoch),
  }),
  creditColumn.display({
    id: 'mode',
    header: 'Mode',
    cell: (ctx) => ctx.row.original.mode,
  }),
  creditColumn.display({
    id: 'weight',
    header: 'Weight',
    cell: (ctx) => formatInteger(ctx.row.original.weight),
  }),
  creditColumn.display({
    id: 'evidence',
    header: 'Evidence',
    cell: (ctx) => ctx.row.original.evidence.replaceAll('_', ' '),
  }),
  creditColumn.display({
    id: 'created',
    header: 'Recorded',
    cell: (ctx) => formatTimestamp(ctx.row.original.createdAt),
  }),
];

const allocationColumn = columnHelper<UserAllocation>();

const allocationColumns: DataTableColumn<UserAllocation>[] = [
  allocationColumn.display({
    id: 'revenueEpoch',
    header: 'Revenue epoch',
    cell: (ctx) => String(ctx.row.original.revenueEpoch),
  }),
  allocationColumn.display({
    id: 'workEpoch',
    header: 'Work epoch',
    cell: (ctx) => String(ctx.row.original.workEpoch),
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
</script>

<svelte:head>
	<title>Payouts · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet emptyPayouts()}
	<p class="text-sm text-muted-foreground">
		No payout requests yet. A request reserves payable balance until an operator approves it or
		you cancel it.
	</p>
{/snippet}

{#snippet emptyCredits()}
	<p class="text-sm text-muted-foreground">
		No confirmed share credit for this epoch.
	</p>
{/snippet}

{#snippet emptyAllocations()}
	<p class="text-sm text-muted-foreground">
		No distribution has reached this account yet.
	</p>
{/snippet}

<PageHeader
	title="Payouts"
	description="Balance, payout destination, and requests from the pool ledger. Mining revenue is recognized only from imported external settlements."
>
	{#if requestBlockedReason}
		<p class="max-w-xs text-sm text-muted-foreground">{requestBlockedReason}</p>
	{/if}
	<Button
		onclick={() => {
			actionError = null;
			requestOpen = true;
		}}
		disabled={requestBlockedReason !== null}
	>
		Request payout
	</Button>
</PageHeader>

{#if modeFailure}
	<div class="mt-6">
		<ActionNote result={modeFailure} />
	</div>
{:else if modeSuccess}
	<div class="mt-6">
		<ActionNote result={modeSuccess} successTitle="Mode saved" />
	</div>
{/if}

<section class="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]" aria-label="Balance and destination">
	<div>
		<h2 class="text-sm font-medium text-foreground">Balance</h2>
		{#if data.balanceError}
			<div class="mt-3">
				<ApiFailureNote failure={data.balanceError} title="Balance unavailable" />
			</div>
		{:else if !data.balance}
			<p class="mt-3 text-sm text-muted-foreground">The pool did not report a balance.</p>
		{:else}
			<dl
				class="mt-3 grid grid-cols-1 divide-y divide-border border-y border-border text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0"
			>
				<div class="py-4 sm:pr-4">
					<dt class="text-muted-foreground">Available</dt>
					<dd class="mt-1 text-lg font-medium text-foreground">
						{formatQu(data.balance.available)}
					</dd>
					<dd class="mt-1 text-xs text-muted-foreground">Ready to request</dd>
				</div>
				<div class="py-4 sm:px-4">
					<dt class="text-muted-foreground">Reserved</dt>
					<dd class="mt-1 text-lg font-medium text-foreground">
						{formatQu(data.balance.reserved)}
					</dd>
					<dd class="mt-1 text-xs text-muted-foreground">Open requests</dd>
				</div>
				<div class="py-4 sm:pl-4">
					<dt class="text-muted-foreground">Paid</dt>
					<dd class="mt-1 text-lg font-medium text-foreground">{formatQu(data.balance.paid)}</dd>
					<dd class="mt-1 text-xs text-muted-foreground">External transfers</dd>
				</div>
			</dl>
			<p class="mt-3 max-w-xl text-xs leading-relaxed text-muted-foreground">
				These amounts come from ledger entries. They are not a provider wallet balance or an
				earnings estimate.
			</p>
		{/if}
	</div>

	<div>
		<div class="flex items-start justify-between gap-3">
			<h2 class="text-sm font-medium text-foreground">Payout destination</h2>
			{#if data.destination}
				<Badge variant={destinationVerified ? 'default' : 'outline'}>
					{formatStatus(data.destination.status)}
				</Badge>
			{:else}
				<Badge variant="outline">None</Badge>
			{/if}
		</div>

		{#if data.destinationError}
			<div class="mt-3">
				<ApiFailureNote failure={data.destinationError} title="Destination unavailable" />
			</div>
		{:else if !data.destination}
			<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
				No Qubic payout identity is registered. The pool stores the address only and never a
				private key.
			</p>
		{:else}
			<p class="mt-3 font-mono text-sm break-all text-foreground">{data.destination.address}</p>
			<p class="mt-2 text-sm leading-relaxed text-muted-foreground">
				{destinationVerified
					? 'Verified for withdrawals. Replacing the address resets verification.'
					: 'Waiting for an operator to verify this Qubic identity.'}
			</p>
		{/if}

		<div class="mt-4">
			<Button
				variant="outline"
				onclick={() => {
					actionError = null;
					destinationOpen = true;
				}}
			>
				{data.destination ? 'Replace destination' : 'Set destination'}
			</Button>
		</div>
	</div>
</section>

<section class="mt-10 border-t border-border pt-6" id="accounting-mode">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 class="text-sm font-medium text-foreground">Accounting mode</h2>
		<p class="text-sm text-muted-foreground">
			Current: {data.accountingMode ?? 'Not reported'}
		</p>
	</div>
	<p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
		Solo pays imported revenue for a bound identity to that identity only. PPLNS pools confirmed
		weight and splits imported revenue by the frozen epoch weights. The mode changes attribution,
		not revenue.
	</p>

	{#if data.modeError}
		<div class="mt-3">
			<ApiFailureNote failure={data.modeError} title="Mode unavailable" />
		</div>
	{/if}
	{#if data.rigsError}
		<div class="mt-3">
			<ApiFailureNote failure={data.rigsError} title="Rig list unavailable" />
		</div>
	{/if}

	<form
		method="POST"
		action="?/mode"
		use:enhance={enhanceLedgerForm}
		class="mt-4 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]"
	>
		<fieldset class="min-w-0">
			<legend class="text-sm font-medium text-foreground">Mode</legend>
			<div class="mt-2 grid gap-2">
				<label class="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
					<input
						type="radio"
						name="mode"
						value="pplns"
						class="mt-1 accent-primary"
						checked={data.accountingMode !== 'solo'}
					/>
					<span>
						<span class="block font-medium text-foreground">PPLNS</span>
						<span class="mt-0.5 block text-muted-foreground">
							Pooled confirmed weight, split by frozen epoch weights.
						</span>
					</span>
				</label>
				<label class="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
					<input
						type="radio"
						name="mode"
						value="solo"
						class="mt-1 accent-primary"
						checked={data.accountingMode === 'solo'}
					/>
					<span>
						<span class="block font-medium text-foreground">Solo</span>
						<span class="mt-0.5 block text-muted-foreground">
							Imported revenue for a bound identity pays that identity only.
						</span>
					</span>
				</label>
			</div>
		</fieldset>

		<div class="space-y-4">
			<div class="space-y-2">
				<Label for="mode-rig">Apply to</Label>
				<select
					id="mode-rig"
					name="rigId"
					class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
				>
					<option value="">Account default</option>
					{#each activeRigs as rig (rig.id)}
						<option value={rig.id}>{rig.name} ({rig.tokenPrefix})</option>
					{/each}
				</select>
				<p class="text-xs leading-relaxed text-muted-foreground">
					A rig override applies to that rig only and replaces any existing override.
				</p>
			</div>
			<Button type="submit" variant="outline">Save mode</Button>
		</div>
	</form>
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="payout-requests">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="payout-requests" class="text-sm font-medium text-foreground">Payout requests</h2>
		{#if requestBlockedReason}
			<p class="max-w-lg text-sm text-muted-foreground">{requestBlockedReason}</p>
		{/if}
	</div>

	{#if data.payoutsError}
		<div class="mt-3">
			<ApiFailureNote failure={data.payoutsError} title="Payout requests unavailable" />
		</div>
	{:else}
		<div class="mt-3">
			<DataTable
				data={data.payouts}
				columns={payoutColumns}
				label="Payout requests"
				empty={emptyPayouts}
			/>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="credits">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h2 id="credits" class="text-sm font-medium text-foreground">Confirmed credit</h2>
			{#if data.creditSummary}
				<p class="mt-1 text-sm text-muted-foreground">
					Epoch {data.creditSummary.workEpoch}, {data.creditSummary.mode}, {data.creditSummary.shares}
					{data.creditSummary.shares === 1 ? 'share' : 'shares'}, weight
					{formatInteger(data.creditSummary.weight)}.
				</p>
			{:else}
				<p class="mt-1 text-sm text-muted-foreground">
					No credit summary is reported for the selected epoch.
				</p>
			{/if}
		</div>
		<form method="GET" action="/payouts#credits" class="flex items-end gap-2">
			<div class="space-y-1">
				<Label for="credit-epoch">Work epoch</Label>
				<Input
					id="credit-epoch"
					name="epoch"
					value={data.creditEpoch ?? ''}
					inputmode="numeric"
					pattern="[0-9]*"
					class="h-9 w-28"
					placeholder="Epoch"
				/>
			</div>
			<Button type="submit" variant="outline" size="sm">Load epoch</Button>
		</form>
	</div>

	{#if data.epochQueryError}
		<div class="mt-3">
			<p class="text-sm text-destructive">{data.epochQueryError}</p>
		</div>
	{/if}
	{#if data.creditSummaryError}
		<div class="mt-3">
			<ApiFailureNote failure={data.creditSummaryError} title="Selected epoch unavailable" />
		</div>
	{/if}
	{#if data.creditsError}
		<div class="mt-3">
			<ApiFailureNote failure={data.creditsError} title="Credit unavailable" />
		</div>
	{:else}
		<div class="mt-3">
			<DataTable
				data={data.credits}
				columns={creditColumns}
				label="Confirmed share credit"
				empty={emptyCredits}
			/>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="allocations">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="allocations" class="text-sm font-medium text-foreground">Revenue allocations</h2>
		<p class="text-sm text-muted-foreground">Distribution of imported revenue by epoch.</p>
	</div>

	{#if data.allocationsError}
		<div class="mt-3">
			<ApiFailureNote failure={data.allocationsError} title="Allocations unavailable" />
		</div>
	{:else}
		<div class="mt-3">
			<DataTable
				data={data.allocations}
				columns={allocationColumns}
				label="Revenue allocations"
				empty={emptyAllocations}
			/>
		</div>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-label="Settlement boundary">
	<h2 class="text-sm font-medium text-foreground">Settlement boundary</h2>
	<p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
		The provider has no transfer or earnings API. Revenue starts only when an operator imports an
		external settlement statement with a source and reference. A payout is marked paid only after
		a real transfer reference exists, and the web never signs a transfer.
	</p>
</section>

<Dialog
	bind:open={destinationOpen}
	onOpenChange={(open) => {
		if (!open) {
			destinationOpen = false;
			actionError = null;
		}
	}}
>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>
				{data.destination ? 'Replace payout destination' : 'Set payout destination'}
			</DialogTitle>
			<DialogDescription>
				Enter the 60-character Qubic identity that should receive payouts.
			</DialogDescription>
		</DialogHeader>
		<form method="POST" action="?/destination" use:enhance={submitDialog} class="space-y-4">
			<input type="hidden" name="intent" value="destination" />
			<div class="space-y-2">
				<Label for="payout-address">Qubic address</Label>
				<Input
					id="payout-address"
					name="address"
					value={data.destination?.address ?? ''}
					maxlength={60}
					autocomplete="off"
					spellcheck="false"
					placeholder="60 uppercase letters"
					required
				/>
			</div>
			{#if data.destination}
				<label class="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
					<input type="checkbox" name="confirm" value="yes" class="mt-0.5 accent-primary" />
					<span>
						Saving a new address resets verification. No payout can be requested until an
						operator verifies it again.
					</span>
				</label>
			{/if}
			{#if actionError?.intent === 'destination'}
				<ApiFailureNote failure={actionError} title="Destination not saved" />
			{/if}
			<DialogFooter>
				<Button type="button" variant="outline" onclick={() => (destinationOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'destination'}>
					{pending === 'destination' ? 'Saving…' : 'Save destination'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	bind:open={requestOpen}
	onOpenChange={(open) => {
		if (!open) {
			requestOpen = false;
			actionError = null;
		}
	}}
>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>Request a payout</DialogTitle>
			<DialogDescription>
				The amount is reserved from the payable balance until an operator approves or cancels
				the request.
			</DialogDescription>
		</DialogHeader>
		<form method="POST" action="?/request" use:enhance={submitDialog} class="space-y-4">
			<input type="hidden" name="intent" value="request" />
			<input type="hidden" name="idempotencyKey" value={requestKey} />
			<div class="space-y-2">
				<Label for="payout-amount">Amount in QU</Label>
				<Input
					id="payout-amount"
					name="amount"
					inputmode="numeric"
					pattern="[1-9][0-9]*"
					placeholder="0"
					required
				/>
				{#if data.balance}
					<p class="text-xs text-muted-foreground">
						Available: {formatQu(data.balance.available)}
					</p>
				{/if}
			</div>
			{#if actionError?.intent === 'request'}
				<ApiFailureNote failure={actionError} title="Payout not requested" />
			{/if}
			<DialogFooter>
				<Button type="button" variant="outline" onclick={() => (requestOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'request'}>
					{pending === 'request' ? 'Requesting…' : 'Request payout'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	open={cancelTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			cancelTarget = null;
			actionError = null;
		}
	}}
>
	<DialogContent>
		{#if cancelTarget}
			<DialogHeader>
				<DialogTitle>Cancel this payout request?</DialogTitle>
				<DialogDescription>
					{formatQu(cancelTarget.amount)} returns to the payable balance. This request cannot
					be restored.
				</DialogDescription>
			</DialogHeader>
			{#if actionError?.intent === 'cancel'}
				<ApiFailureNote failure={actionError} title="Request not cancelled" />
			{/if}
			<form method="POST" action="?/cancel" use:enhance={submitDialog}>
				<input type="hidden" name="intent" value="cancel" />
				<input type="hidden" name="payoutId" value={cancelTarget.id} />
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (cancelTarget = null)}>
						Keep request
					</Button>
					<Button type="submit" variant="destructive" disabled={pending === 'cancel'}>
						{pending === 'cancel' ? 'Cancelling…' : 'Cancel request'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>
