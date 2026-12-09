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

<section class={cn('pixel-frame bg-ink-900/40 p-6 sm:p-8', className)} aria-label={label}>
	<div class="flex items-center gap-2" aria-hidden="true">
		<span class="size-1.5 bg-bone-50"></span>
		<span class="size-1.5 bg-bone-500"></span>
		<span class="size-1.5 bg-line-strong"></span>
	</div>
	<p class="eyebrow mt-6">{label}</p>
	<h2 class="mt-3 font-display text-xl leading-snug tracking-[-0.02em] text-bone-50">{title}</h2>
	<p class="mt-3 max-w-2xl text-sm leading-relaxed text-bone-300">{description}</p>
	{#if children}
		<div class="mt-6 flex flex-wrap items-center gap-3">
			{@render children()}
		</div>
	{/if}
</section>
