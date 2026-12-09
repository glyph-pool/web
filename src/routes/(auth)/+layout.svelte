<script lang="ts">
import BrandMark from '$lib/components/BrandMark.svelte';

let { children } = $props();
</script>

<div class="flex min-h-dvh flex-col bg-ink-950">
	<header class="border-b border-line">
		<div class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
			<a href="/" aria-label="Glyph Pool home">
				<BrandMark size={26} />
			</a>
			<a href="/" class="eyebrow transition-colors hover:text-bone-100">back to pool</a>
		</div>
	</header>

	<main id="main" class="flex flex-1 items-center justify-center px-5 py-12 sm:py-16">
		{@render children()}
	</main>

	<footer class="border-t border-line">
		<div
			class="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 font-mono text-[10px] tracking-[0.08em] text-bone-500 sm:px-8"
		>
			<p>Apache-2.0 · pool.glyphq.org</p>
			<a href="/protocol" class="transition-colors hover:text-bone-100">GPP/1</a>
		</div>
	</footer>
</div>
