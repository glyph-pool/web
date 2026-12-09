<script lang="ts">
import type { Snippet } from 'svelte';

let {
  eyebrow,
  title,
  description = '',
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: Snippet;
} = $props();
</script>

<header
	class="flex flex-col gap-6 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between"
>
	<div class="min-w-0">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<p class="eyebrow">{eyebrow}</p>
		</div>
		<h1 class="mt-5 font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50">
			{title}
		</h1>
		{#if description}
			<p class="mt-3 max-w-xl text-sm leading-relaxed text-bone-300">{description}</p>
		{/if}
	</div>
	{#if children}
		<div class="flex shrink-0 flex-wrap items-center gap-3">
			{@render children()}
		</div>
	{/if}
</header>
