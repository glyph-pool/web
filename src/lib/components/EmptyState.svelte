<script lang="ts">
import type { Snippet } from 'svelte';
import { cn } from '$lib/utils.js';

let {
  label,
  title,
  description,
  class: className = '',
  children,
}: {
  label: string;
  title: string;
  description: string;
  class?: string;
  children?: Snippet;
} = $props();
</script>

<section
	class={cn('rounded-lg border border-border bg-card p-6 sm:p-8', className)}
	aria-label={label}
>
	<h2 class="font-sans text-xl leading-snug font-medium tracking-[-0.02em] text-ink">{title}</h2>
	<p class="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
	{#if children}
		<div class="mt-6 flex flex-wrap items-center gap-3">
			{@render children()}
		</div>
	{/if}
</section>
