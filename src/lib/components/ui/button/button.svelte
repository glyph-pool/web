<script lang="ts" module>
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn, type WithElementRef } from '$lib/utils.js';

export const buttonVariants = tv({
  base: "focus-visible:outline-1 focus-visible:outline-offset-3 focus-visible:outline-bone-50 aria-invalid:border-bone-50 rounded-none border border-transparent bg-clip-padding font-mono text-[11px] font-medium tracking-[0.16em] uppercase [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors duration-150 outline-none select-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  variants: {
    variant: {
      default: 'border-bone-50 bg-bone-50 text-ink-950 hover:border-bone-100 hover:bg-bone-100',
      outline:
        'border-line-strong bg-transparent text-bone-100 hover:border-bone-500 hover:text-bone-50 aria-expanded:border-bone-500',
      secondary: 'border-line bg-ink-800 text-bone-100 hover:border-line-strong hover:bg-ink-700',
      ghost:
        'border-transparent text-bone-300 hover:bg-ink-800 hover:text-bone-50 aria-expanded:bg-ink-800 aria-expanded:text-bone-50',
      destructive:
        'border-line-strong bg-ink-900 text-bone-50 hover:border-bone-50 hover:bg-ink-800',
      link: 'border-transparent text-bone-100 underline decoration-line-strong underline-offset-4 hover:text-bone-50 hover:decoration-bone-500',
    },
    size: {
      default:
        'h-11 gap-2 px-4 sm:h-10 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
      xs: "h-8 gap-1 px-2 text-[10px] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
      sm: "h-9 gap-1.5 px-3 text-[10px] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
      lg: 'h-12 gap-2 px-6 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5',
      icon: 'size-11 sm:size-10',
      'icon-xs': "size-8 [&_svg:not([class*='size-'])]:size-3",
      'icon-sm': 'size-9',
      'icon-lg': 'size-11',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
  WithElementRef<HTMLAnchorAttributes> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
  };
</script>

<script lang="ts">
	let {
		class: className,
		variant = "default",
		size = "default",
		ref = $bindable(null),
		href = undefined,
		type = "button",
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? "link" : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
