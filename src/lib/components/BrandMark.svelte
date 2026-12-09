<script lang="ts">
let {
  size = 28,
  class: className = '',
  showWordmark = true,
}: { size?: number; class?: string; showWordmark?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-2.5 {className}">
	<svg
		width={size}
		height={size}
		viewBox="0 0 32 32"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		class="shrink-0"
		aria-hidden="true"
	>
		<circle cx="16" cy="16" r="11.5" stroke="#0b0c0d" stroke-width="1.6" />
		<path d="M16 4.5A11.5 11.5 0 0 1 27.5 16" stroke="#2547ff" stroke-width="2.4" />
		<circle cx="16" cy="16" r="3.1" fill="#0b0c0d" />
		<circle cx="16" cy="16" r="6.4" stroke="#0b0c0d" stroke-opacity="0.22" stroke-width="0.9" />
	</svg>
	{#if showWordmark}
		<span class="font-sans text-[15px] font-semibold tracking-[-0.02em] text-ink">Glyph Pool</span>
	{/if}
</span>
