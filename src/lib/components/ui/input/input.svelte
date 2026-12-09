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

const inputClass =
  'h-11 w-full min-w-0 rounded-md border border-input bg-paper-raised px-3.5 py-1 font-sans text-[15px] text-ink transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-faint focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 aria-invalid:border-destructive disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-line disabled:bg-secondary disabled:text-muted-foreground file:h-8 file:text-sm file:font-medium file:inline-flex file:border-0 file:bg-transparent file:text-foreground';
</script>

{#if type === "file"}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(inputClass, className)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(inputClass, className)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}
