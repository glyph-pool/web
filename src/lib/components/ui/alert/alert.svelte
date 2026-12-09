<script lang="ts" module>
import { tv, type VariantProps } from 'tailwind-variants';

export const alertVariants = tv({
  base: "grid gap-1 rounded-none border border-line bg-ink-900 px-3 py-2.5 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4 group/alert relative w-full",
  variants: {
    variant: {
      default: 'bg-ink-900 text-bone-100',
      destructive:
        'border-line-strong bg-ink-900 text-bone-50 *:data-[slot=alert-description]:text-bone-300 *:[svg]:text-current',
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
