<script lang="ts">
import BrandMark from '$lib/components/BrandMark.svelte';

let { children } = $props();
</script>

<div class="flex min-h-dvh flex-col">
	<header class="border-b border-border">
		<div class="wrap flex h-[4.5rem] items-center justify-between">
			<a href="/" aria-label="Glyph Pool home">
				<BrandMark size={24} />
			</a>
			<a href="/" class="link-quiet text-sm text-muted-foreground hover:text-ink">Back to site</a>
		</div>
	</header>

	<main id="main" class="flex flex-1 items-center">
		<div class="wrap grid gap-12 py-12 lg:grid-cols-12 lg:items-center lg:py-16">
			<aside class="hidden lg:col-span-5 lg:block">
				<p class="max-w-[12ch] font-serif text-[clamp(2.9rem,4.4vw,4.2rem)] leading-[1.02] tracking-[-0.02em] text-ink">
					An account for the web. A Rig ID for the machine.
				</p>
				<p class="mt-6 max-w-[26rem] text-[15px] leading-relaxed text-muted-foreground">
					The pool account manages rigs and reads the ledger. The miner holds one Rig ID and no
					account password. The web never holds a wallet key.
				</p>
				<dl class="mt-10 max-w-[24rem] border-t border-border">
					<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
						<dt class="text-[13px] text-muted-foreground">Email address</dt>
						<dd class="text-[13px] text-ink">Not required</dd>
					</div>
					<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
						<dt class="text-[13px] text-muted-foreground">Miner credential</dt>
						<dd class="text-[13px] text-ink">Rig ID only</dd>
					</div>
					<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
						<dt class="text-[13px] text-muted-foreground">Wallet custody</dt>
						<dd class="text-[13px] text-ink">None</dd>
					</div>
				</dl>
			</aside>

			<div class="w-full lg:col-span-5 lg:col-start-8">
				{@render children()}
			</div>
		</div>
	</main>

	<footer class="border-t border-border">
		<div class="wrap flex flex-col gap-2 py-4 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
			<p>Apache-2.0 · pool.glyphq.org</p>
			<a href="/protocol" class="transition-colors hover:text-ink">GPP/1 protocol</a>
		</div>
	</footer>
</div>
