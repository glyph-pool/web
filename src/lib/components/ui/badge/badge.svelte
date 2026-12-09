<script lang="ts" module>
import { tv, type VariantProps } from 'tailwind-variants';

export const badgeVariants = tv({
  base: 'h-5 gap-1 rounded-none border px-1.5 py-0 font-mono text-[10px] tracking-[0.14em] uppercase font-normal transition-colors duration-150 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 [&>svg]:size-3! group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-bone-50 aria-invalid:border-bone-50 [&>svg]:pointer-events-none',
  variants: {
    variant: {
      default: 'border-bone-50 bg-bone-50 text-ink-950 [a]:hover:bg-bone-100',
      secondary:
        'border-line bg-ink-800 text-bone-300 [a]:hover:border-line-strong [a]:hover:text-bone-100',
      destructive: 'border-line-strong bg-ink-900 text-bone-50 [a]:hover:border-bone-500',
      outline: 'border-line text-bone-300 [a]:hover:border-line-strong [a]:hover:text-bone-100',
      ghost: 'border-transparent text-bone-500 [a]:hover:text-bone-100',
      link: 'border-transparent text-bone-100 underline underline-offset-4 hover:text-bone-50',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import { cn, type WithElementRef } from "$lib/utils.js";
	import type { HTMLAnchorAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = "default",
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<svelte:element
	this={href ? "a" : "span"}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
