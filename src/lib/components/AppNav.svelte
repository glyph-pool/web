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

<nav aria-label="Pool navigation" class={cn('flex flex-col gap-1', className)}>
	{#each items as item (item.href)}
		{@const Icon = item.icon}
		{@const active = isActive(item.href)}
		<a
			href={item.href}
			onclick={onNavigate}
			aria-current={active ? 'page' : undefined}
			class={cn(
				'group flex min-h-11 items-center gap-3 border px-3 py-2 font-mono text-[11px] tracking-[0.12em] uppercase transition-colors duration-150',
				active
					? 'border-line bg-ink-800 text-bone-50'
					: 'border-transparent text-bone-500 hover:border-line hover:text-bone-100',
			)}
		>
			<Icon size={16} class={active ? 'text-bone-50' : 'text-bone-500 group-hover:text-bone-300'} />
			<span class="truncate">{item.label}</span>
			{#if active}
				<span class="ml-auto size-1 shrink-0 bg-bone-50" aria-hidden="true"></span>
			{/if}
		</a>
	{/each}
</nav>
