<script lang="ts">
let {
  size = 28,
  class: className = '',
  showWordmark = true,
}: { size?: number; class?: string; showWordmark?: boolean } = $props();
</script>

<span class="flex items-center gap-3 {className}">
	<img
		src="/brand/glyph-on-dark.png"
		alt=""
		width={size}
		height={size}
		class="shrink-0"
		style="width: {size}px; height: {size}px"
		decoding="async"
	/>
	{#if showWordmark}
		<span class="font-display text-sm font-medium tracking-[0.12em] text-bone-50">
			GLYPH POOL
		</span>
	{/if}
</span>
