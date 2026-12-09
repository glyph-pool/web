<script lang="ts" module>
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn, type WithElementRef } from '$lib/utils.js';

export const buttonVariants = tv({
  base: "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring aria-invalid:border-destructive rounded-md border border-transparent bg-clip-padding font-sans text-sm font-medium [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out outline-none select-none active:translate-y-px active:scale-[0.99] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  variants: {
    variant: {
      default:
        'border-primary bg-primary text-primary-foreground hover:border-cobalt-deep hover:bg-cobalt-deep',
      outline:
        'border-line-strong bg-transparent text-ink hover:border-ink hover:bg-secondary/50 aria-expanded:border-ink',
      secondary: 'border-transparent bg-secondary text-ink hover:bg-paper-sunk',
      ghost:
        'border-transparent text-muted-foreground hover:bg-secondary hover:text-ink aria-expanded:bg-secondary aria-expanded:text-ink',
      destructive: 'border-destructive bg-destructive text-destructive-foreground hover:bg-danger',
      link: 'border-transparent text-primary underline decoration-primary/30 underline-offset-4 hover:text-cobalt-deep hover:decoration-cobalt-deep',
    },
    size: {
      default: 'h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
      xs: "h-8 gap-1 rounded-sm px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
      sm: "h-9 gap-1.5 px-3.5 text-[13px] has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-3.5",
      lg: 'h-12 gap-2 px-6 text-[15px] has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5',
      icon: 'size-11',
      'icon-xs': "size-8 [&_svg:not([class*='size-'])]:size-3",
      'icon-sm': 'size-9',
      'icon-lg': 'size-12',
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
