<script lang="ts">
import { cn } from '$lib/utils.js';

export type StepState = 'done' | 'active' | 'unknown';

type Step = {
  label: string;
  value: string;
  state: StepState;
};

let { steps, class: className = '' }: { steps: Step[]; class?: string } = $props();
</script>

<ol class={cn('grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4', className)}>
	{#each steps as step, index (step.label)}
		<li class="bg-ink-950 p-4 sm:p-5">
			<div class="flex items-center justify-between gap-3">
				<span class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
					{String(index + 1).padStart(2, '0')}
				</span>
				<span class="flex gap-1" aria-hidden="true">
					{#each [0, 1, 2] as segment (segment)}
						<span
							class="block size-1.5 {step.state === 'done' ||
							(step.state === 'active' && segment === 0)
								? 'bg-bone-50'
								: step.state === 'active'
									? 'bg-line-strong'
									: 'bg-ink-700'}"
						></span>
					{/each}
				</span>
			</div>
			<p class="mt-8 font-mono text-[11px] tracking-[0.12em] text-bone-100 uppercase">
				{step.label}
			</p>
			<p class="mt-2 text-sm leading-relaxed text-bone-300">{step.value}</p>
		</li>
	{/each}
</ol>
