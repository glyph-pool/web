<script lang="ts" module>
import { tv, type VariantProps } from 'tailwind-variants';

export const alertVariants = tv({
  base: "group/alert relative grid w-full gap-1 rounded-md border border-border bg-card px-4 py-3 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2.5 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  variants: {
    variant: {
      default: 'bg-card text-ink',
      destructive:
        'border-destructive/30 bg-[#fbedea] text-destructive *:data-[slot=alert-description]:text-[#7a1e16] *:[svg]:text-current',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type AlertVariant = VariantProps<typeof alertVariants>['variant'];
</script>

<script lang="ts">
	import { cn, type WithElementRef } from "$lib/utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		variant = "default",
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: AlertVariant;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert"
	role="alert"
	class={cn(alertVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
