<script lang="ts">
import type { Snippet } from 'svelte';

let {
  title,
  description = '',
  children,
}: {
  title: string;
  description?: string;
  children?: Snippet;
} = $props();
</script>

<header
	class="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between"
>
	<div class="min-w-0">
		<h1 class="font-sans text-[1.9rem] leading-[1.05] font-medium tracking-[-0.035em] text-ink sm:text-[2.25rem]">
			{title}
		</h1>
		{#if description}
			<p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{description}</p>
		{/if}
	</div>
	{#if children}
		<div class="flex shrink-0 flex-wrap items-center gap-3">
			{@render children()}
		</div>
	{/if}
</header>
