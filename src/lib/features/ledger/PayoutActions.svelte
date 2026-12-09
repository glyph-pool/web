<script lang="ts">
import type { Payout } from './types.js';

let { payout, onCancel }: { payout: Payout; onCancel: (payout: Payout) => void } = $props();

const cancellable = $derived(payout.status === 'requested' || payout.status === 'approved');
</script>

{#if cancellable}
	<button
		type="button"
		class="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring"
		onclick={() => onCancel(payout)}
	>
		Cancel
	</button>
{:else}
	<span class="text-sm text-muted-foreground">Final</span>
{/if}
