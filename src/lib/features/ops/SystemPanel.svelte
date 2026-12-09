<script lang="ts">
import {
  ClockCircleLinearIcon,
  CpuBoltLinearIcon,
  DocumentTextLinearIcon,
  GlobeLinearIcon,
  HeartPulseLinearIcon,
  ServerCogLinearIcon,
  ShieldKeyholeLinearIcon,
} from '@solar-icons/svelte';
import type { Component } from 'svelte';
import { formatUptime, type OpsSystem } from './overview.js';
import SteppedMeter from './SteppedMeter.svelte';

let { system }: { system: OpsSystem } = $props();

type ConfigTile = {
  label: string;
  value: boolean | null;
  detail: string;
  icon: Component<{ size?: number | string; class?: string }>;
};

const presenceLabel = (value: boolean | null): string => {
  if (value === true) return 'configured';
  if (value === false) return 'missing';
  return 'not reported';
};

const meterFilled = (value: boolean | null): number | null => {
  if (value === true) return 3;
  if (value === false) return 0;
  return null;
};

const configTiles: ConfigTile[] = $derived([
  {
    label: 'provider',
    value: system.providerConfigured,
    detail:
      system.providerConfigured === null
        ? 'Presence flag not reported by the API.'
        : 'Provider base URL and token presence flag.',
    icon: ServerCogLinearIcon,
  },
  {
    label: 'scorer',
    value: system.scorerConfigured,
    detail:
      system.scorerConfigured === null
        ? 'Presence flag not reported by the API.'
        : 'Scorer endpoint presence flag.',
    icon: CpuBoltLinearIcon,
  },
  {
    label: 'turnstile',
    value: system.turnstileConfigured,
    detail:
      system.turnstileConfigured === null
        ? 'Presence flag not reported by the API.'
        : 'Registration Turnstile presence flag.',
    icon: ShieldKeyholeLinearIcon,
  },
  {
    label: 'readiness',
    value: null,
    detail: 'Not exposed by this endpoint. No readiness probe is inferred.',
    icon: HeartPulseLinearIcon,
  },
]);

const details: {
  label: string;
  value: string;
  icon: Component<{ size?: number | string; class?: string }>;
}[] = $derived([
  {
    label: 'environment',
    value: system.environment ?? 'not reported',
    icon: GlobeLinearIcon,
  },
  {
    label: 'version',
    value: system.version ?? 'not reported',
    icon: DocumentTextLinearIcon,
  },
  {
    label: 'uptime',
    value: formatUptime(system.uptimeSeconds),
    icon: ClockCircleLinearIcon,
  },
]);
</script>

<section class="mt-8" aria-labelledby="ops-system">
	<div class="pixel-frame bg-ink-950">
		<div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
			<div class="flex items-center gap-3">
				<span class="flex gap-1" aria-hidden="true">
					<span class="size-1.5 bg-bone-50"></span>
					<span class="size-1.5 bg-bone-300"></span>
					<span class="size-1.5 bg-line-strong"></span>
				</span>
				<h2 id="ops-system" class="eyebrow">system / configuration</h2>
			</div>
			<span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
				presence only
			</span>
		</div>

		<dl class="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
			{#each configTiles as tile (tile.label)}
				{@const Icon = tile.icon}
				<div class="min-w-0 bg-ink-950 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-3">
						<dt class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">
							{tile.label}
						</dt>
						<Icon size={15} class="shrink-0 text-bone-500" />
					</div>
					<dd class="mt-5 font-mono text-sm tracking-[0.08em] text-bone-100 uppercase">
						{presenceLabel(tile.value)}
					</dd>
					<dd class="mt-3">
						<SteppedMeter filled={meterFilled(tile.value)} />
					</dd>
					<dd class="mt-3 text-xs leading-relaxed text-bone-500">{tile.detail}</dd>
				</div>
			{/each}
		</dl>

		<dl class="grid gap-px border-t border-line bg-line sm:grid-cols-3">
			{#each details as detail (detail.label)}
				{@const Icon = detail.icon}
				<div class="flex min-w-0 items-center justify-between gap-4 bg-ink-950 px-4 py-3">
					<dt class="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
						<Icon size={13} class="shrink-0" />
						{detail.label}
					</dt>
					<dd class="min-w-0 truncate text-right font-mono text-[11px] text-bone-100">
						{detail.value}
					</dd>
				</div>
			{/each}
		</dl>

		<p class="border-t border-line px-4 py-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500 sm:px-5">
			The API reports boolean presence flags only. Provider URLs, tokens, scorer addresses, and
			secret values are never returned to this page.
		</p>
	</div>
</section>
