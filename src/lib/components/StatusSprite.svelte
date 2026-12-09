<script lang="ts">
import { cn } from '$lib/utils.js';

export type SpriteState = 'online' | 'degraded' | 'offline' | 'unknown' | 'checking';

const PATTERNS: Record<SpriteState, boolean[]> = {
  online: [true, false, true, false, true, false, true, false, true],
  degraded: [true, false, true, false, true, false, true, false, false],
  offline: [true, true, true, false, false, false, true, true, true],
  unknown: [true, false, true, false, false, false, true, false, true],
  checking: [true, false, false, false, true, false, false, false, true],
};

let { state = 'unknown', class: className = '' }: { state?: SpriteState; class?: string } =
  $props();

const cells = $derived(PATTERNS[state]);
const lit = $derived(
  state === 'online'
    ? 'bg-bone-50'
    : state === 'degraded'
      ? 'bg-bone-300'
      : state === 'offline'
        ? 'bg-bone-500'
        : 'bg-line-strong',
);
</script>

<span
	class={cn('grid size-4 shrink-0 grid-cols-3 gap-px', className)}
	aria-hidden="true"
	data-sprite={state}
>
	{#each cells as cell}
		<span class={cell ? cn('block size-1', lit) : 'block size-1'}></span>
	{/each}
</span>
