<script lang="ts">
import type { HTMLInputAttributes, HTMLInputTypeAttribute } from 'svelte/elements';
import { cn, type WithElementRef } from '$lib/utils.js';

type InputType = Exclude<HTMLInputTypeAttribute, 'file'>;

type Props = WithElementRef<
  Omit<HTMLInputAttributes, 'type'> &
    ({ type: 'file'; files?: FileList | null } | { type?: InputType; files?: undefined })
>;

let {
  ref = $bindable(null),
  value = $bindable(),
  type,
  files = $bindable(),
  class: className,
  'data-slot': dataSlot = 'input',
  ...restProps
}: Props = $props();
</script>

{#if type === "file"}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"dark:bg-input/30 border-input focus-visible:border-bone-300 aria-invalid:border-bone-50 h-11 rounded-none border bg-ink-950 px-3 py-1 font-mono text-sm text-bone-50 transition-colors duration-150 file:h-8 file:text-sm file:font-medium focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-bone-50 md:text-sm w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-bone-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-line disabled:bg-ink-900 disabled:text-bone-500",
			className
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"dark:bg-input/30 border-input focus-visible:border-bone-300 aria-invalid:border-bone-50 h-11 rounded-none border bg-ink-950 px-3 py-1 font-mono text-sm text-bone-50 transition-colors duration-150 file:h-8 file:text-sm file:font-medium focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-bone-50 md:text-sm w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-bone-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-line disabled:bg-ink-900 disabled:text-bone-500",
			className
		)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}
