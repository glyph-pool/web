<script lang="ts">
import { cn } from '$lib/utils.js';

let {
  filled = null,
  total = 3,
  class: className = '',
}: { filled?: number | null; total?: number; class?: string } = $props();

const cells = $derived(Array.from({ length: Math.max(1, Math.floor(total)) }, (_, index) => index));
</script>

<span class={cn('flex items-center gap-1', className)} aria-hidden="true">
	{#each cells as cell (cell)}
		<span
			class={cn(
				'block h-2 w-3',
				filled === null
					? 'bg-ink-700'
					: cell < filled
						? 'bg-bone-50'
						: 'border border-line-strong bg-transparent',
			)}
		></span>
	{/each}
</span>
