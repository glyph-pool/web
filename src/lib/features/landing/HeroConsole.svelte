<script lang="ts">
import PoolStatus from '$lib/components/PoolStatus.svelte';
import { poolStatus } from '$lib/stores/pool-status.svelte.js';
import SystemMap from './SystemMap.svelte';

$effect(() => poolStatus.subscribe());

function reported(value: string | undefined): string {
  if (poolStatus.state === 'checking') return 'checking';
  if (poolStatus.state === 'unavailable') return 'unavailable';
  return value ?? 'not reported';
}

const version = $derived(poolStatus.version ? `v${poolStatus.version}` : reported(undefined));
const environment = $derived(reported(poolStatus.environment));
</script>

<aside class="pixel-frame min-w-0 bg-ink-950" aria-label="Pool system boundaries and live status">
	<div class="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
		<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
			system map / live status
		</p>
		<span class="flex gap-1" aria-hidden="true">
			<span class="size-1.5 bg-bone-50"></span>
			<span class="size-1.5 bg-bone-300"></span>
			<span class="size-1.5 bg-line-strong"></span>
		</span>
	</div>

	<div class="p-4">
		<SystemMap />
	</div>

	<dl class="divide-y divide-line border-t border-line font-mono text-[11px] tracking-[0.06em]">
		<div class="flex items-center justify-between gap-6 px-4 py-3">
			<dt class="text-bone-500 uppercase">pool</dt>
			<dd><PoolStatus /></dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 px-4 py-3">
			<dt class="text-bone-500 uppercase">version</dt>
			<dd class="text-right text-bone-100">{version}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 px-4 py-3">
			<dt class="text-bone-500 uppercase">environment</dt>
			<dd class="text-right text-bone-100">{environment}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 px-4 py-3">
			<dt class="text-bone-500 uppercase">wire</dt>
			<dd class="text-right text-bone-100">GPP/1 · draft</dd>
		</div>
	</dl>

	<p
		class="border-t border-line px-4 py-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500"
	>
		Read from <span class="text-bone-300">/api/v1/public/status</span> every 30 s. No hashrate,
		miner count, or balance is inferred.
	</p>
</aside>
