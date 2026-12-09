<script lang="ts">
import EmptyState from '$lib/components/EmptyState.svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
import PixelSteps from '$lib/components/PixelSteps.svelte';
import StatusSprite from '$lib/components/StatusSprite.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '$lib/components/ui/card/index.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatCount, formatTimestamp, pluralize } from '$lib/features/miner/format';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

function poolSprite(status: string | null): 'online' | 'degraded' | 'offline' | 'unknown' {
  if (status === 'ok') return 'online';
  if (status === 'degraded') return 'degraded';
  if (status === 'offline') return 'offline';
  return 'unknown';
}

const overview = $derived(data.overview);
const rigs = $derived(data.rigs);
const activeRigs = $derived(rigs.filter((rig) => rig.revokedAt === null));
const revokedCount = $derived(rigs.length - activeRigs.length);

const latestContact = $derived.by((): string | null => {
  let latest: string | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const rig of rigs) {
    if (!rig.lastSeenAt) continue;
    const time = Date.parse(rig.lastSeenAt);
    if (Number.isNaN(time) || time <= latestTime) continue;
    latestTime = time;
    latest = rig.lastSeenAt;
  }
  return latest;
});

const username = $derived(overview?.user.username ?? data.account.username);
const displayName = $derived(overview?.user.displayUsername ?? null);
const role = $derived(overview?.user.role ?? data.account.role);
const memberSince = $derived(overview?.user.createdAt ?? data.account.createdAt);
const sessionExpires = $derived(overview?.session.expiresAt ?? data.sessionExpiresAt);
const accountId = $derived(overview?.user.id ?? null);

const poolStatus = $derived(overview?.pool.status ?? null);
const poolVersion = $derived(overview?.pool.version ?? null);
const poolEnvironment = $derived(overview?.pool.environment ?? null);
const poolLabel = $derived(
  poolStatus === null
    ? 'pool status not reported'
    : `pool ${poolStatus}${poolVersion ? ` · v${poolVersion}` : ''}`,
);

const rigCountsAvailable = $derived(data.rigsError === null);

const steps = $derived([
  {
    label: 'account',
    value: `@${username} · ${role ?? 'role not reported'}`,
    state: 'done' as const,
  },
  {
    label: 'session',
    value: sessionExpires ? `expires ${formatTimestamp(sessionExpires)}` : 'expiry not reported',
    state: sessionExpires ? ('done' as const) : ('unknown' as const),
  },
  {
    label: 'rig id',
    value: data.rigsError
      ? 'rig list unavailable'
      : rigs.length === 0
        ? 'none created'
        : `${pluralize(activeRigs.length, 'active rig')} · ${revokedCount} revoked`,
    state: !data.rigsError && rigs.length > 0 ? ('done' as const) : ('unknown' as const),
  },
  {
    label: 'rig contact',
    value: latestContact ? `last seen ${formatTimestamp(latestContact)}` : 'not reported',
    state: latestContact ? ('done' as const) : ('unknown' as const),
  },
]);

const previewRigs = $derived(rigs.slice(0, 4));
</script>

<svelte:head>
	<title>Dashboard — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Overview"
	title={username}
	description="Account, session, and rig state reported by the pool. Mining credit and share activity appear only when the API returns them."
>
	<Badge variant="outline">{role ?? 'role not reported'}</Badge>
	{#if data.account.role === 'admin'}
		<Button href="/ops" variant="outline" size="sm">Operations</Button>
	{/if}
</PageHeader>

{#if data.overviewError}
	<ApiFailureNote
		class="mt-6"
		failure={data.overviewError}
		title="Account overview unavailable"
	/>
{/if}

<PixelSteps {steps} class="mt-8" />

<section class="mt-8 grid gap-px bg-line lg:grid-cols-[1.1fr_0.9fr]" aria-label="Account console">
	<div class="bg-ink-950 p-5 sm:p-6">
		<div class="flex items-center justify-between gap-4 border-b border-line pb-3">
			<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
				rig console / account
			</p>
			<span class="flex gap-1" aria-hidden="true">
				<span class="size-1.5 bg-bone-50"></span>
				<span class="size-1.5 bg-bone-300"></span>
				<span class="size-1.5 bg-line-strong"></span>
			</span>
		</div>

		<dl class="divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">username</dt>
				<dd class="truncate text-right text-bone-100">{username}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">display name</dt>
				<dd class="truncate text-right text-bone-100">
					{displayName ?? 'not reported'}
				</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">role</dt>
				<dd class="text-right text-bone-100">{role ?? 'not reported'}</dd>
			</div>
			{#if accountId}
				<div class="flex items-baseline justify-between gap-6 py-3">
					<dt class="text-bone-500 uppercase">account id</dt>
					<dd class="min-w-0 text-right text-bone-100 break-all">{accountId}</dd>
				</div>
			{/if}
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">account created</dt>
				<dd class="text-right text-bone-100 tabular-nums">{formatTimestamp(memberSince)}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">session expires</dt>
				<dd class="text-right text-bone-100 tabular-nums">
					{formatTimestamp(sessionExpires)}
				</dd>
			</div>
			<div class="flex items-center justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">pool</dt>
				<dd class="flex min-w-0 items-center gap-2">
					<StatusSprite state={poolSprite(poolStatus)} />
					<span class="truncate text-bone-100">{poolLabel}</span>
				</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-bone-500 uppercase">environment</dt>
				<dd class="truncate text-right text-bone-100">
					{poolEnvironment ?? 'not reported'}
				</dd>
			</div>
		</dl>
	</div>

	<div class="flex flex-col justify-between gap-6 bg-ink-900/40 p-5 sm:p-6">
		<div>
			<p class="eyebrow">Rig state</p>
			<div class="mt-4 grid grid-cols-3 gap-px bg-line">
				<div class="bg-ink-950 p-3">
					<p class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">active</p>
					<p
						class="mt-2 font-mono {rigCountsAvailable
							? 'text-xl tabular-nums'
							: 'text-[11px]'} tracking-[0.02em] text-bone-50 break-words"
					>
						{rigCountsAvailable ? formatCount(activeRigs.length) : formatCount(null)}
					</p>
				</div>
				<div class="bg-ink-950 p-3">
					<p class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">total</p>
					<p
						class="mt-2 font-mono {rigCountsAvailable
							? 'text-xl tabular-nums'
							: 'text-[11px]'} tracking-[0.02em] text-bone-50 break-words"
					>
						{rigCountsAvailable ? formatCount(rigs.length) : formatCount(null)}
					</p>
				</div>
				<div class="bg-ink-950 p-3">
					<p class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
						revoked
					</p>
					<p
						class="mt-2 font-mono {rigCountsAvailable
							? 'text-xl tabular-nums'
							: 'text-[11px]'} tracking-[0.02em] text-bone-50 break-words"
					>
						{rigCountsAvailable ? formatCount(revokedCount) : formatCount(null)}
					</p>
				</div>
			</div>
			<dl class="mt-4 divide-y divide-line border-y border-line font-mono text-[11px]">
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">last contact</dt>
					<dd class="text-right text-bone-100 tabular-nums">
						{latestContact
						? formatTimestamp(latestContact)
						: rigs.length > 0
							? 'no contact reported'
							: 'not reported'}
					</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">live online state</dt>
					<dd class="text-right text-bone-100">not reported</dd>
				</div>
			</dl>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<Button href="/rigs" variant="outline">Manage rigs</Button>
			<Button href="/settings" variant="ghost">Settings</Button>
		</div>
	</div>
</section>

<section class="mt-10" aria-labelledby="dashboard-rigs">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="dashboard-rigs" class="eyebrow">Rigs</h2>
		{#if rigs.length > 0}
			<a
				href="/rigs"
				class="font-mono text-[10px] tracking-[0.14em] text-bone-300 uppercase underline decoration-line-strong underline-offset-4 hover:text-bone-50"
			>
				all rigs
			</a>
		{/if}
	</div>

	{#if data.rigsError}
		<div class="mt-4">
			<ApiFailureNote failure={data.rigsError} title="Rig inventory unavailable" />
		</div>
	{:else if rigs.length === 0}
		<EmptyState
			class="mt-4"
			label="Rig inventory"
			title="No rig connected"
			description="The account and web session are active. Create a Rig ID and configure the miner with that ID only; this page will show the pool's reported rig state."
		>
			<Button href="/rigs" variant="outline">Create a rig</Button>
			<Button href="/download" variant="ghost">Miner distribution</Button>
		</EmptyState>
	{:else}
		<ul class="mt-4 grid gap-px bg-line sm:grid-cols-2">
			{#each previewRigs as rig (rig.id)}
				<li class="bg-ink-950">
					<a href="/rigs" class="block h-full p-4 transition-colors hover:bg-ink-900">
						<div class="flex items-start justify-between gap-3">
							<div class="flex min-w-0 items-start gap-2">
								<StatusSprite
									state={rig.revokedAt ? 'offline' : 'unknown'}
									class="mt-0.5"
								/>
								<span class="min-w-0">
									<span
										class="block truncate font-display text-base tracking-[-0.01em] text-bone-50"
									>
										{rig.name}
									</span>
									<span class="mt-1 block font-mono text-[10px] text-bone-500 break-all">
										{rig.tokenPrefix}
									</span>
								</span>
							</div>
							<Badge variant={rig.revokedAt ? 'outline' : 'secondary'}>
								{rig.revokedAt ? 'revoked' : 'active'}
							</Badge>
						</div>
						<dl class="mt-4 grid grid-cols-2 gap-3 font-mono text-[10px]">
							<div class="min-w-0">
								<dt class="tracking-[0.12em] text-bone-500 uppercase">last seen</dt>
								<dd class="mt-1 text-bone-300 tabular-nums">
									{rig.lastSeenAt ? formatTimestamp(rig.lastSeenAt) : 'never seen'}
								</dd>
							</div>
							<div class="min-w-0">
								<dt class="tracking-[0.12em] text-bone-500 uppercase">created</dt>
								<dd class="mt-1 text-bone-300 tabular-nums">
									{formatTimestamp(rig.createdAt)}
								</dd>
							</div>
						</dl>
					</a>
				</li>
			{/each}
		</ul>
		{#if rigs.length > previewRigs.length}
			<p class="mt-3 font-mono text-[10px] tracking-[0.1em] text-bone-500 uppercase">
				{rigs.length - previewRigs.length} more in
				<a href="/rigs" class="text-bone-300 underline underline-offset-4 hover:text-bone-50">
					all rigs
				</a>
			</p>
		{/if}
	{/if}
</section>

<section class="mt-10" aria-labelledby="mining-activity">
	<h2 id="mining-activity" class="eyebrow">Mining activity</h2>
	<div class="mt-4 grid gap-4 md:grid-cols-2">
		<Card>
			<CardHeader>
				<CardTitle>Mining credit</CardTitle>
				<CardDescription>Not reported for this account.</CardDescription>
			</CardHeader>
			<CardContent>
				<p class="text-sm leading-relaxed text-bone-300">
					The overview endpoint returns no credit balance. When the pool ledger exposes
					per-epoch credit, it will be read from that response — this page will not show a zero
					as measured credit.
				</p>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>Share activity</CardTitle>
				<CardDescription>Not reported for this account.</CardDescription>
			</CardHeader>
			<CardContent>
				<p class="text-sm leading-relaxed text-bone-300">
					Accepted and rejected share counts are not part of the overview response. Nothing is
					estimated; the section stays unavailable until the pool returns real share state.
				</p>
			</CardContent>
		</Card>
	</div>
</section>
