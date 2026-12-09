<script lang="ts">
import StatusSprite from '$lib/components/StatusSprite.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '$lib/components/ui/table/index.js';
import { formatUtc, type OpsRecentUser } from './overview.js';

let { users }: { users: OpsRecentUser[] | null } = $props();

type Standing = {
  label: string;
  state: 'online' | 'degraded' | 'offline' | 'unknown' | 'checking';
};

function standing(user: OpsRecentUser): Standing {
  if (user.banned === true) return { label: 'banned', state: 'offline' };
  if (user.banned === false) return { label: 'not banned', state: 'online' };
  return { label: 'not reported', state: 'unknown' };
}
</script>

<section class="mt-8" aria-labelledby="ops-recent-users">
	<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
		<div>
			<h2 id="ops-recent-users" class="eyebrow">recent accounts</h2>
			<p class="mt-2 max-w-xl text-sm leading-relaxed text-bone-300">
				The ten newest accounts reported by the pool. Role and standing are shown exactly as
				returned; no action is simulated.
			</p>
		</div>
	</div>

	{#if users === null}
		<div class="mt-4 border border-line bg-ink-950 px-4 py-5 sm:px-5">
			<p class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
				recent accounts unavailable
			</p>
			<p class="mt-2 text-sm leading-relaxed text-bone-300">
				The admin overview did not include a readable recent-user list.
			</p>
		</div>
	{:else if users.length === 0}
		<div class="mt-4 border border-line bg-ink-950 px-4 py-5 sm:px-5">
			<p class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
				no accounts reported
			</p>
			<p class="mt-2 text-sm leading-relaxed text-bone-300">
				The API returned an empty recent-user list. Nothing is substituted for it.
			</p>
		</div>
	{:else}
		<div class="mt-4 hidden border border-line bg-ink-950 sm:block">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>username</TableHead>
						<TableHead>role</TableHead>
						<TableHead>created</TableHead>
						<TableHead class="text-right">standing</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{#each users as user, index (index)}
						{@const state = standing(user)}
						<TableRow>
							<TableCell class="max-w-72">
								<span class="block truncate text-bone-100" title={user.username ?? undefined}>
									{user.username ?? 'not reported'}
								</span>
							</TableCell>
							<TableCell>
								{#if user.role}
									<Badge variant={user.role === 'admin' ? 'outline' : 'secondary'}>
										{user.role}
									</Badge>
								{:else}
									<span class="text-bone-500">not reported</span>
								{/if}
							</TableCell>
							<TableCell class="font-mono text-[11px] text-bone-300">
								{formatUtc(user.createdAt)}
							</TableCell>
							<TableCell>
								<span class="flex items-center justify-end gap-2 font-mono text-[10px] tracking-[0.12em] text-bone-300 uppercase">
									<StatusSprite state={state.state} />
									{state.label}
								</span>
							</TableCell>
						</TableRow>
					{/each}
				</TableBody>
			</Table>
		</div>

		<ul class="mt-4 divide-y divide-line border border-line bg-ink-950 sm:hidden">
			{#each users as user, index (index)}
				{@const state = standing(user)}
				<li class="p-4">
					<div class="flex items-start justify-between gap-3">
						<p class="min-w-0 font-mono text-[12px] break-all text-bone-100">
							{user.username ?? 'not reported'}
						</p>
						<span class="flex shrink-0 items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-bone-300 uppercase">
							<StatusSprite state={state.state} />
							{state.label}
						</span>
					</div>
					<dl class="mt-3 grid grid-cols-2 gap-3 font-mono text-[10px]">
						<div class="min-w-0">
							<dt class="tracking-[0.14em] text-bone-500 uppercase">role</dt>
							<dd class="mt-1 text-bone-100">
								{#if user.role}
									<Badge variant={user.role === 'admin' ? 'outline' : 'secondary'}>
										{user.role}
									</Badge>
								{:else}
									<span class="text-bone-500">not reported</span>
								{/if}
							</dd>
						</div>
						<div class="min-w-0">
							<dt class="tracking-[0.14em] text-bone-500 uppercase">created</dt>
							<dd class="mt-1 text-bone-300">{formatUtc(user.createdAt)}</dd>
						</div>
					</dl>
				</li>
			{/each}
		</ul>
	{/if}
</section>
