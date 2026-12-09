<script lang="ts">
import { toast } from 'svelte-sonner';
import { goto } from '$app/navigation';
import { authClient } from '$lib/auth/client';
import { signOutOfPool } from '$lib/auth/sign-out';
import BrandMark from '$lib/components/BrandMark.svelte';
import PoolStatus from '$lib/components/PoolStatus.svelte';

let { children } = $props();

const session = authClient.useSession();
let signingOut = $state(false);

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
	<header class="border-b border-line bg-ink-950">
		<div
			class="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3 sm:px-8"
		>
			<a href="/" aria-label="Glyph Pool home">
				<BrandMark size={28} />
			</a>

			<nav aria-label="Primary" class="hidden items-center gap-6 sm:flex">
				<a href="/protocol" class="eyebrow transition-colors hover:text-bone-100">protocol</a>
				<a href="/download" class="eyebrow transition-colors hover:text-bone-100">download</a>
			</nav>

			<div class="flex items-center gap-4">
				<PoolStatus class="max-md:hidden" />
				<nav aria-label="Account" class="flex items-center gap-4 sm:gap-5">
					{#if $session.isPending}
						<span class="eyebrow" aria-live="polite">checking session…</span>
					{:else if $session.data?.user}
						<a href="/dashboard" class="eyebrow transition-colors hover:text-bone-100">
							dashboard
						</a>
						<button
							type="button"
							onclick={onSignOut}
							disabled={signingOut}
							class="eyebrow transition-colors hover:text-bone-100 disabled:opacity-60"
						>
							{signingOut ? 'signing out…' : 'sign out'}
						</button>
					{:else}
						<a href="/login" class="eyebrow transition-colors hover:text-bone-100">sign in</a>
						<a
							href="/register"
							class="inline-flex h-9 items-center border border-line-strong px-4 font-mono text-[10px] tracking-[0.18em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50"
						>
							register
						</a>
					{/if}
				</nav>
			</div>
		</div>

		<div class="border-t border-line sm:hidden">
			<nav aria-label="Primary mobile" class="mx-auto flex w-full max-w-6xl items-center gap-6 px-5 py-2">
				<a href="/protocol" class="eyebrow transition-colors hover:text-bone-100">protocol</a>
				<a href="/download" class="eyebrow transition-colors hover:text-bone-100">download</a>
				<PoolStatus class="ml-auto" />
			</nav>
		</div>
	</header>

	<main id="main" class="flex-1">
		{@render children()}
	</main>

	<footer class="border-t border-line">
		<div
			class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] md:items-end"
		>
			<div class="max-w-sm">
				<a href="/" aria-label="Glyph Pool home">
					<BrandMark size={24} />
				</a>
				<p class="mt-4 text-sm leading-relaxed text-bone-500">
					Community infrastructure for Qubic L1. Miners, scoring, and settlement in one pool.
				</p>
			</div>

			<div class="grid gap-8 sm:grid-cols-3 md:gap-12">
				<nav aria-label="Product" class="flex flex-col gap-2">
					<p class="eyebrow">Product</p>
					<a href="/download" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Download
					</a>
					<a href="/protocol" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Protocol
					</a>
					<a href="/dashboard" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Dashboard
					</a>
				</nav>
				<nav aria-label="Account" class="flex flex-col gap-2">
					<p class="eyebrow">Account</p>
					<a href="/login" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Sign in
					</a>
					<a href="/register" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Register
					</a>
					<a href="/settings" class="text-sm text-bone-300 transition-colors hover:text-bone-50">
						Settings
					</a>
				</nav>
				<div class="flex flex-col gap-2">
					<p class="eyebrow">Pool</p>
					<PoolStatus showVersion />
				</div>
			</div>
		</div>
		<div class="border-t border-line">
			<div
				class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-4 font-mono text-[10px] tracking-[0.08em] text-bone-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"
			>
				<p>Apache-2.0 · pool.glyphq.org</p>
				<p>Early access · no live mining data reported</p>
			</div>
		</div>
	</footer>
</div>
