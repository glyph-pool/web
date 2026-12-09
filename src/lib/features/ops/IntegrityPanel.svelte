<script lang="ts">
import { columnHelper, DataTable, type DataTableColumn } from '$lib/components/data-table/index.js';
import { formatInteger } from '$lib/features/ledger/format.js';
import type { IntegrityReport } from '$lib/features/ledger/types.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import type { ApiFailure } from '$lib/features/miner/types.js';

type Unbalanced = IntegrityReport['unbalanced'][number];

let { integrity, error }: { integrity: IntegrityReport | null; error: ApiFailure | null } =
  $props();

const balanced = $derived(
  integrity !== null && integrity.unbalanced.length === 0 && integrity.duplicateKeys === 0,
);

const column = columnHelper<Unbalanced>();

const columns: DataTableColumn<Unbalanced>[] = [
  column.display({
    id: 'txn',
    header: 'Transaction',
    cell: (ctx) => ctx.row.original.txnId,
  }),
  column.display({
    id: 'total',
    header: 'Total',
    cell: (ctx) => ctx.row.original.total,
  }),
  column.display({
    id: 'debits',
    header: 'Debits',
    cell: (ctx) => ctx.row.original.debits,
  }),
  column.display({
    id: 'credits',
    header: 'Credits',
    cell: (ctx) => ctx.row.original.credits,
  }),
];
</script>

<section aria-labelledby="ledger-integrity">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="ledger-integrity" class="text-sm font-medium text-foreground">Ledger integrity</h2>
		{#if integrity}
			<p class="text-sm {balanced ? 'text-muted-foreground' : 'text-destructive'}">
				{balanced ? 'Balanced' : 'Attention required'}
			</p>
		{/if}
	</div>

	{#if error}
		<div class="mt-3">
			<ApiFailureNote failure={error} title="Integrity report unavailable" />
		</div>
	{:else if !integrity}
		<p class="mt-2 text-sm text-muted-foreground">The pool did not return an integrity report.</p>
	{:else}
		<p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
			{formatInteger(String(integrity.transactions))} transactions checked.
			{formatInteger(String(integrity.unbalanced.length))} unbalanced.
			{formatInteger(String(integrity.duplicateKeys))} duplicate idempotency keys.
			{#if !balanced}
				Stop settlement until each row is resolved.
			{/if}
		</p>
		{#if integrity.unbalanced.length > 0}
			<div class="mt-3">
				<DataTable
					data={integrity.unbalanced}
					{columns}
					label="Unbalanced ledger transactions"
					dense
				/>
			</div>
		{/if}
	{/if}
</section>
