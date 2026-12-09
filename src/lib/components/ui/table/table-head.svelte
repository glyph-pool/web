<script lang="ts">
import type { HTMLThAttributes } from 'svelte/elements';
import { cn, type WithElementRef } from '$lib/utils.js';

let {
  ref = $bindable(null),
  class: className,
  children,
  ...restProps
}: WithElementRef<HTMLThAttributes> = $props();
</script>

<th bind:this={ref} data-slot="table-head" class={cn("text-bone-500 h-10 px-3 text-left align-middle font-mono text-[10px] font-normal tracking-[0.14em] uppercase whitespace-nowrap border-b border-line [&:has([role=checkbox])]:pr-0", className)} {...restProps}>
	{@render children?.()}
</th>
