<script lang="ts" module>
import { tv, type VariantProps } from 'tailwind-variants';

export const badgeVariants = tv({
  base: 'group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-sm border px-2 py-0 text-[11px] font-medium tracking-[0.01em] transition-colors duration-150 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive [&>svg]:size-3! [&>svg]:pointer-events-none',
  variants: {
    variant: {
      default: 'border-ink bg-ink text-paper [a]:hover:bg-ink-soft',
      secondary: 'border-transparent bg-secondary text-ink-soft [a]:hover:bg-paper-sunk',
      destructive:
        'border-destructive/30 bg-destructive/10 text-destructive [a]:hover:border-destructive',
      outline: 'border-line-strong text-muted-foreground [a]:hover:border-ink [a]:hover:text-ink',
      ghost: 'border-transparent text-faint [a]:hover:text-ink',
      link: 'border-transparent text-primary underline underline-offset-4 hover:text-cobalt-deep',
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
