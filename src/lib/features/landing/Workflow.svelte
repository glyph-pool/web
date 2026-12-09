<script lang="ts">
const steps = [
  {
    title: 'Provider issues the work',
    detail:
      'The mining provider owns the epoch, anchor, parent ANN, and task descriptor. The pool does not invent a job.',
    fact: 'epoch · job',
  },
  {
    title: 'Pool opens the route',
    detail:
      'Work is projected into one authenticated GPP/1 session per rig, with typed version and capability negotiation.',
    fact: 'hello · welcome',
  },
  {
    title: 'Rig walks the network',
    detail:
      'The miner searches for a better child ANN and submits the candidate with a UUIDv7 idempotency key.',
    fact: 'share · bpp9000',
  },
  {
    title: 'Pool replays, provider settles',
    detail:
      'The native scorer re-scores the candidate. Only the provider verdict may write credit for the share.',
    fact: 'verdict · credit',
  },
];
</script>

<ol class="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
	{#each steps as step, index (step.fact)}
		<li class="bg-ink-950 p-5 sm:p-6">
			<div class="flex items-center justify-between gap-3">
				<span class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
					{String(index + 1).padStart(2, '0')}
				</span>
				<span class="flex gap-1" aria-hidden="true">
					{#each [0, 1, 2, 3] as segment (segment)}
						<span
							class="block size-1.5 {segment <= index ? 'bg-bone-50' : 'bg-ink-700'}"
						></span>
					{/each}
				</span>
			</div>
			<h3 class="mt-10 font-display text-base leading-snug tracking-[-0.01em] text-bone-100">
				{step.title}
			</h3>
			<p class="mt-3 text-sm leading-relaxed text-bone-500">{step.detail}</p>
			<p class="mt-5 font-mono text-[10px] tracking-[0.12em] text-bone-300 uppercase">
				{step.fact}
			</p>
		</li>
	{/each}
</ol>
