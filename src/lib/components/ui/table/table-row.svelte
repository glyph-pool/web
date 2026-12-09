<script lang="ts">
import type { HTMLAttributes } from 'svelte/elements';
import { cn, type WithElementRef } from '$lib/utils.js';

let {
  ref = $bindable(null),
  class: className,
  children,
  ...restProps
}: WithElementRef<HTMLAttributes<HTMLTableRowElement>> = $props();
</script>

<tr
	bind:this={ref}
	data-slot="table-row"
	class={cn("border-b border-line transition-colors duration-150 hover:bg-ink-900/60 data-[state=selected]:bg-ink-800 has-aria-expanded:bg-ink-900/60", className)}
	{...restProps}
>
	{@render children?.()}
</tr>
