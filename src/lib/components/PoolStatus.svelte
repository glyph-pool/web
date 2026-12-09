<script lang="ts">
import { poolStatus } from '$lib/stores/pool-status.svelte.js';

let { showVersion = false, class: className = '' }: { showVersion?: boolean; class?: string } =
  $props();

const label = $derived.by(() => {
  if (poolStatus.state === 'checking') return 'Checking pool status';
  if (poolStatus.state === 'unavailable') return 'Status unavailable';
  const status = poolStatus.status ?? 'unknown';
  if (poolStatus.state === 'online') {
    const version = showVersion && poolStatus.version ? ` · v${poolStatus.version}` : '';
    return `Pool ${status}${version}`;
  }
  return `Pool ${status}`;
});

const dotClass = $derived.by(() => {
  if (poolStatus.state === 'online') return 'bg-primary';
  if (poolStatus.state === 'unavailable' || poolStatus.state === 'checking')
    return 'border border-line-strong bg-transparent';
  return 'bg-ink';
});

$effect(() => poolStatus.subscribe());
</script>

<span class="inline-flex items-center gap-2 {className}">
	<span class="size-1.5 shrink-0 rounded-full {dotClass}" aria-hidden="true"></span>
	<span class="truncate text-xs text-muted-foreground" aria-live="polite">{label}</span>
</span>
