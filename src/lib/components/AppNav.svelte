<script lang="ts">
import type { Component } from 'svelte';
import { page } from '$app/state';
import { cn } from '$lib/utils.js';

export type NavEntry = {
  href: string;
  label: string;
  icon: Component<{ size?: number | string; class?: string }>;
};

let {
  items,
  onNavigate,
  class: className = '',
}: { items: NavEntry[]; onNavigate?: () => void; class?: string } = $props();

function isActive(href: string): boolean {
  const pathname = page.url.pathname;
  return pathname === href || pathname.startsWith(`${href}/`);
}
</script>

<nav aria-label="Pool navigation" class={cn('flex flex-col gap-0.5', className)}>
	{#each items as item (item.href)}
		{@const Icon = item.icon}
		{@const active = isActive(item.href)}
		<a
			href={item.href}
			onclick={onNavigate}
			aria-current={active ? 'page' : undefined}
			class={cn(
				'group relative flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150',
				active
					? 'bg-secondary font-medium text-ink'
					: 'text-muted-foreground hover:bg-secondary/60 hover:text-ink',
			)}
		>
			{#if active}
				<span
					class="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary"
					aria-hidden="true"
				></span>
			{/if}
			<Icon size={17} class={active ? 'text-ink' : 'text-faint group-hover:text-ink-soft'} />
			<span class="truncate">{item.label}</span>
		</a>
	{/each}
</nav>
