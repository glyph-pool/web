<script lang="ts">
import { Tooltip as TooltipPrimitive } from 'bits-ui';
import type { ComponentProps } from 'svelte';
import type { WithoutChildrenOrChild } from '$lib/utils.js';
import { cn } from '$lib/utils.js';
import TooltipPortal from './tooltip-portal.svelte';

let {
  ref = $bindable(null),
  class: className,
  sideOffset = 0,
  side = 'top',
  children,
  arrowClasses,
  portalProps,
  ...restProps
}: TooltipPrimitive.ContentProps & {
  arrowClasses?: string;
  portalProps?: WithoutChildrenOrChild<ComponentProps<typeof TooltipPortal>>;
} = $props();
</script>

<TooltipPortal {...portalProps}>
	<TooltipPrimitive.Content
		bind:ref
		data-slot="tooltip-content"
		{sideOffset}
		{side}
		class={cn(
			"data-open:animate-in data-open:fade-in-0 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-closed:animate-out data-closed:fade-out-0 inline-flex items-center gap-1.5 rounded-none border border-bone-50 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm z-50 w-fit max-w-xs origin-(--bits-tooltip-content-transform-origin) bg-bone-50 text-ink-950",
			className
		)}
		{...restProps}
	>
		{@render children?.()}
		<TooltipPrimitive.Arrow>
			{#snippet child({ props })}
				<!-- Like Radix: the wrapper takes the popper transforms, only the inner square rotates. -->
				<div {...props}>
					<div
						class={cn(
							"size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-none z-50 translate-y-[calc(-50%_-_2px)] bg-bone-50 fill-bone-50",
							arrowClasses
						)}
						data-side={props["data-side"]}
					></div>
				</div>
			{/snippet}
		</TooltipPrimitive.Arrow>
	</TooltipPrimitive.Content>
</TooltipPortal>
