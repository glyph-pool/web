<script lang="ts">
import type { Payout } from '$lib/features/ledger/types.js';

let {
  payout,
  onApprove,
  onMarkPaid,
  onCancel,
}: {
  payout: Payout;
  onApprove: (payout: Payout) => void;
  onMarkPaid: (payout: Payout) => void;
  onCancel: (payout: Payout) => void;
} = $props();

const actionClass =
  'text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring';
</script>

<div class="flex items-center justify-end gap-4 whitespace-nowrap">
	{#if payout.status === 'requested'}
		<button type="button" class={actionClass} onclick={() => onApprove(payout)}>Approve</button>
	{/if}
	{#if payout.status === 'approved'}
		<button type="button" class={actionClass} onclick={() => onMarkPaid(payout)}>Mark paid</button>
	{/if}
	{#if payout.status === 'requested' || payout.status === 'approved'}
		<button
			type="button"
			class="text-sm text-destructive underline-offset-4 hover:underline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring"
			onclick={() => onCancel(payout)}
		>
			Cancel
		</button>
	{:else}
		<span class="text-sm text-muted-foreground">Final</span>
	{/if}
</div>
