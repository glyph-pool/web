<script lang="ts">
import { CloseCircleLinearIcon, HamburgerMenuLinearIcon } from '@solar-icons/svelte';
import { toast } from 'svelte-sonner';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { authClient } from '$lib/auth/client';
import { signOutOfPool } from '$lib/auth/sign-out';
import BrandMark from '$lib/components/BrandMark.svelte';
import PoolStatus from '$lib/components/PoolStatus.svelte';
import { Button } from '$lib/components/ui/button/index.js';
import { pageMotion } from '$lib/motion/page-motion';

let { children } = $props();

const session = authClient.useSession();
let signingOut = $state(false);
let menuOpen = $state(false);

$effect(() => {
  page.url.pathname;
  menuOpen = false;
});

async function onSignOut(): Promise<void> {
  if (signingOut) return;
  signingOut = true;
  try {
    const failure = await signOutOfPool();
    if (failure) {
      toast.error(failure);
      return;
    }
    await goto('/');
  } finally {
    signingOut = false;
  }
}
</script>

<div class="flex min-h-dvh flex-col">
	<header class="sticky top-0 z-40 border-b border-border bg-paper">
		<div class="wrap flex h-[4.5rem] items-center justify-between gap-6">
			<a href="/" aria-label="Glyph Pool home" class="shrink-0">
				<BrandMark size={24} />
			</a>

			<nav aria-label="Primary" class="hidden items-center gap-7 md:flex">
				<a
					href="/protocol"
					class="link-quiet text-sm text-ink-soft transition-colors hover:text-ink"
					aria-current={page.url.pathname === '/protocol' ? 'page' : undefined}
				>
					Protocol
				</a>
				<a
					href="/download"
					class="link-quiet text-sm text-ink-soft transition-colors hover:text-ink"
					aria-current={page.url.pathname === '/download' ? 'page' : undefined}
				>
					Download
				</a>
			</nav>

			<div class="flex items-center gap-4">
				<PoolStatus class="hidden lg:inline-flex" />
				<nav aria-label="Account" class="hidden items-center gap-4 sm:flex">
					{#if $session.isPending}
						<span class="text-xs text-muted-foreground">Checking session</span>
					{:else if $session.data?.user}
						<a href="/dashboard" class="link-quiet text-sm text-ink-soft hover:text-ink">
							Dashboard
						</a>
						<button
							type="button"
							onclick={onSignOut}
							disabled={signingOut}
							class="link-quiet text-sm text-muted-foreground hover:text-ink disabled:opacity-50"
						>
							{signingOut ? 'Signing out…' : 'Sign out'}
						</button>
					{:else}
						<a href="/login" class="link-quiet text-sm text-ink-soft hover:text-ink">Sign in</a>
						<Button href="/register" size="sm">Create account</Button>
					{/if}
				</nav>

				<button
					type="button"
					class="inline-flex size-11 items-center justify-center rounded-md border border-border text-ink transition-colors hover:bg-secondary md:hidden"
					aria-expanded={menuOpen}
					aria-controls="mobile-menu"
					aria-label={menuOpen ? 'Close menu' : 'Open menu'}
					onclick={() => (menuOpen = !menuOpen)}
				>
					{#if menuOpen}
						<CloseCircleLinearIcon size={20} />
					{:else}
						<HamburgerMenuLinearIcon size={20} />
					{/if}
				</button>
			</div>
		</div>

		{#if menuOpen}
			<div id="mobile-menu" class="border-t border-border bg-paper md:hidden">
				<div class="wrap flex flex-col gap-1 py-4">
					<a href="/protocol" class="rounded-md px-2 py-3 text-base text-ink hover:bg-secondary">
						Protocol
					</a>
					<a href="/download" class="rounded-md px-2 py-3 text-base text-ink hover:bg-secondary">
						Download
					</a>
					<div class="my-2 h-px bg-border"></div>
					{#if $session.data?.user}
						<a href="/dashboard" class="rounded-md px-2 py-3 text-base text-ink hover:bg-secondary">
							Dashboard
						</a>
						<button
							type="button"
							onclick={onSignOut}
							disabled={signingOut}
							class="rounded-md px-2 py-3 text-left text-base text-muted-foreground hover:bg-secondary hover:text-ink disabled:opacity-50"
						>
							{signingOut ? 'Signing out…' : 'Sign out'}
						</button>
					{:else}
						<a href="/login" class="rounded-md px-2 py-3 text-base text-ink hover:bg-secondary">
							Sign in
						</a>
						<Button href="/register" class="mt-2 w-full">Create account</Button>
					{/if}
					<div class="mt-3 border-t border-border pt-4">
						<PoolStatus showVersion />
					</div>
				</div>
			</div>
		{/if}
	</header>

	<main id="main" class="flex-1" use:pageMotion>
		{@render children()}
	</main>

	<footer class="border-t border-border">
		<div class="wrap grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:gap-16">
			<div class="max-w-sm">
				<a href="/" aria-label="Glyph Pool home">
					<BrandMark size={22} />
				</a>
				<p class="mt-4 text-sm leading-relaxed text-muted-foreground">
					A community mining pool for Qubic L1. Rig IDs, typed sessions, and provider-final
					accounting.
				</p>
			</div>

			<nav aria-label="Product" class="flex flex-col gap-3">
				<h2 class="text-[13px] font-medium text-ink">Product</h2>
				<a href="/protocol" class="w-fit text-sm text-muted-foreground hover:text-ink">Protocol</a>
				<a href="/download" class="w-fit text-sm text-muted-foreground hover:text-ink">Download</a>
				<a href="/dashboard" class="w-fit text-sm text-muted-foreground hover:text-ink">
					Dashboard
				</a>
			</nav>

			<nav aria-label="Account" class="flex flex-col gap-3">
				<h2 class="text-[13px] font-medium text-ink">Account</h2>
				<a href="/login" class="w-fit text-sm text-muted-foreground hover:text-ink">Sign in</a>
				<a href="/register" class="w-fit text-sm text-muted-foreground hover:text-ink">
					Create account
				</a>
				<a href="/settings" class="w-fit text-sm text-muted-foreground hover:text-ink">Settings</a>
			</nav>
		</div>

		<div class="border-t border-border">
			<div
				class="wrap flex flex-col gap-2 py-4 text-xs text-faint sm:flex-row sm:items-center sm:justify-between"
			>
				<p>Apache-2.0 · pool.glyphq.org</p>
				<p>GPP/1 draft 1.0.0-draft.1 · no miner build published</p>
			</div>
		</div>
	</footer>
</div>
