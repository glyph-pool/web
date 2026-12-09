<script lang="ts">
import { poolStatus } from '$lib/stores/pool-status.svelte.js';
import StatusSprite from './StatusSprite.svelte';

let { showVersion = false, class: className = '' }: { showVersion?: boolean; class?: string } =
  $props();

const label = $derived.by(() => {
  if (poolStatus.state === 'checking') return 'checking pool';
  if (poolStatus.state === 'unavailable') return 'pool status unavailable';
  const status = poolStatus.status ?? 'unknown';
  if (poolStatus.state === 'online') {
    const version = showVersion && poolStatus.version ? ` · v${poolStatus.version}` : '';
    return `pool ${status}${version}`;
  }
  return `pool ${status}`;
});

$effect(() => poolStatus.subscribe());
</script>

<span class="inline-flex items-center gap-2 {className}">
	<StatusSprite state={poolStatus.state === 'unavailable' ? 'unknown' : poolStatus.state} />
	<span class="font-mono text-[10px] tracking-[0.14em] text-bone-300 uppercase" aria-live="polite">
		{label}
	</span>
</span>
