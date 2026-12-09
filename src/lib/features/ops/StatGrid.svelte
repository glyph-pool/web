<script lang="ts">
import {
  CpuLinearIcon,
  MonitorLinearIcon,
  ShieldLinearIcon,
  UserBlockLinearIcon,
  UsersGroupRoundedLinearIcon,
} from '@solar-icons/svelte';
import type { Component } from 'svelte';
import { formatCount, formatUtc, type OpsOverview } from './overview.js';

let { overview, fetchedAt }: { overview: OpsOverview; fetchedAt: string } = $props();

type Tile = {
  label: string;
  value: number;
  hint: string;
  icon: Component<{ size?: number | string; class?: string }>;
};

const tiles: Tile[] = $derived([
  {
    label: 'users total',
    value: overview.users.total,
    hint: 'registered accounts',
    icon: UsersGroupRoundedLinearIcon,
  },
  {
    label: 'admins',
    value: overview.users.admins,
    hint: 'accounts with the admin role',
    icon: ShieldLinearIcon,
  },
  {
    label: 'banned',
    value: overview.users.banned,
    hint: 'accounts currently banned',
    icon: UserBlockLinearIcon,
  },
  {
    label: 'active sessions',
    value: overview.sessions.active,
    hint: 'sessions not yet expired',
    icon: MonitorLinearIcon,
  },
  {
    label: 'miner profiles',
    value: overview.miners.profiles,
    hint: 'persisted rig profiles',
    icon: CpuLinearIcon,
  },
]);
</script>

<section aria-labelledby="ops-population">
	<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		<div>
			<h2 id="ops-population" class="eyebrow">population</h2>
			<p class="mt-2 max-w-xl text-sm leading-relaxed text-bone-300">
				SQL counts returned by the pool at request time. There is no trend, history, or inferred
				value on this page.
			</p>
		</div>
		<p class="font-mono text-[10px] tracking-[0.12em] text-bone-500 uppercase">
			snapshot {formatUtc(fetchedAt)}
		</p>
	</div>

	<dl class="mt-4 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 xl:grid-cols-5">
		{#each tiles as tile (tile.label)}
			{@const Icon = tile.icon}
			<div class="min-w-0 bg-ink-950 p-4 last:col-span-2 sm:p-5 sm:last:col-span-1">
				<div class="flex items-center justify-between gap-3">
					<dt class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">
						{tile.label}
					</dt>
					<Icon size={15} class="shrink-0 text-bone-500" />
				</div>
				<dd class="mt-5 font-mono text-[1.75rem] leading-none tracking-[-0.02em] break-all text-bone-50 tabular-nums sm:text-3xl">
					{formatCount(tile.value)}
				</dd>
				<dd class="mt-2 text-xs leading-relaxed text-bone-500">{tile.hint}</dd>
			</div>
		{/each}
	</dl>
</section>
