<script lang="ts">
import {
  BanknoteLinearIcon as BanknoteIcon,
  CpuLinearIcon as CpuIcon,
  HamburgerMenuLinearIcon as HamburgerIcon,
  HomeLinearIcon as HomeIcon,
  SettingsLinearIcon as SettingsIcon,
  ShieldLinearIcon as ShieldIcon,
} from '@solar-icons/svelte';
import type { Snippet } from 'svelte';
import { page } from '$app/state';
import AppAccountMenu from '$lib/components/AppAccountMenu.svelte';
import AppNav, { type NavEntry } from '$lib/components/AppNav.svelte';
import BrandMark from '$lib/components/BrandMark.svelte';
import PoolStatus from '$lib/components/PoolStatus.svelte';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '$lib/components/ui/sheet/index.js';
import type { LayoutData } from './$types';

let { data, children }: { data: LayoutData; children: Snippet } = $props();

let mobileOpen = $state(false);

const navItems: NavEntry[] = $derived([
  { href: '/dashboard', label: 'Overview', icon: HomeIcon },
  { href: '/rigs', label: 'Rigs', icon: CpuIcon },
  { href: '/payouts', label: 'Payouts', icon: BanknoteIcon },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
  ...(data.account.role === 'admin'
    ? [{ href: '/ops', label: 'Operations', icon: ShieldIcon }]
    : []),
]);

$effect(() => {
  page.url.pathname;
  mobileOpen = false;
});
</script>

{#snippet sidebarBody(withBrand: boolean)}
	{#if withBrand}
		<div class="flex h-[4.5rem] shrink-0 items-center border-b border-border px-5">
			<a href="/dashboard" aria-label="Glyph Pool dashboard">
				<BrandMark size={24} />
			</a>
		</div>
	{/if}

	<div class="flex-1 overflow-y-auto px-3 py-4">
		<AppNav items={navItems} onNavigate={() => (mobileOpen = false)} />
	</div>

	<div class="flex flex-col gap-3 border-t border-border p-3">
		<PoolStatus showVersion class="px-2" />
		<AppAccountMenu username={data.account.username} role={data.account.role} />
	</div>
{/snippet}

<div class="flex min-h-dvh flex-col lg:flex-row">
	<aside
		class="sticky top-0 hidden h-dvh w-[15.5rem] shrink-0 flex-col border-r border-border bg-paper lg:flex"
	>
		{@render sidebarBody(true)}
	</aside>

	<div class="flex min-w-0 flex-1 flex-col">
		<header
			class="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-paper px-4 lg:hidden"
		>
			<div class="flex min-w-0 items-center gap-3">
				<Sheet bind:open={mobileOpen}>
					<SheetTrigger
						class="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-border text-ink transition-colors hover:bg-secondary"
						aria-label="Open navigation"
					>
						<HamburgerIcon size={18} />
					</SheetTrigger>
					<SheetContent side="left" class="w-80 max-w-[85vw] gap-0 p-0">
						<SheetHeader class="border-b border-border px-4 py-3">
							<SheetTitle>
								<a
									href="/dashboard"
									aria-label="Glyph Pool dashboard"
									onclick={() => (mobileOpen = false)}
								>
									<BrandMark size={22} />
								</a>
							</SheetTitle>
							<SheetDescription class="sr-only">Pool navigation</SheetDescription>
						</SheetHeader>
						<div class="flex min-h-0 flex-1 flex-col">
							{@render sidebarBody(false)}
						</div>
					</SheetContent>
				</Sheet>

				<a href="/dashboard" aria-label="Glyph Pool dashboard" class="min-w-0">
					<BrandMark size={22} />
				</a>
			</div>
			<PoolStatus class="min-w-0 max-w-[45%] truncate" />
		</header>

		<main id="main" class="min-w-0 flex-1">
			<div class="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
				{@render children()}
			</div>
		</main>
	</div>
</div>
