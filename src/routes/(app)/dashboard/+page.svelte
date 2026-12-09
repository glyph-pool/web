<script lang="ts">
import { columnHelper, DataTable, type DataTableColumn } from '$lib/components/data-table/index.js';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Button } from '$lib/components/ui/button/index.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatTimestamp } from '$lib/features/miner/format';
import {
  activeRigs,
  latestContact,
  revokedRigs,
  rigStateLabel,
} from '$lib/features/miner/state.js';
import type { Rig } from '$lib/features/miner/types.js';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

const overview = $derived(data.overview);
const rigs = $derived(data.rigs);
const active = $derived(activeRigs(rigs));
const revoked = $derived(revokedRigs(rigs));
const contact = $derived(latestContact(rigs));

const username = $derived(overview?.user.username ?? data.account.username);
const displayName = $derived(overview?.user.displayUsername ?? null);
const role = $derived(overview?.user.role ?? data.account.role);
const memberSince = $derived(overview?.user.createdAt ?? data.account.createdAt);
const sessionExpires = $derived(overview?.session.expiresAt ?? data.sessionExpiresAt);
const poolStatus = $derived(overview?.pool.status ?? null);
const poolVersion = $derived(overview?.pool.version ?? null);
const poolEnvironment = $derived(overview?.pool.environment ?? null);

const modeLabel = $derived(
  data.accountingMode === 'solo'
    ? 'Solo'
    : data.accountingMode === 'pplns'
      ? 'PPLNS'
      : 'Not reported',
);

const modeDetail = $derived(
  data.accountingMode === 'solo'
    ? 'Imported revenue for a bound identity pays that identity only.'
    : data.accountingMode === 'pplns'
      ? 'Confirmed weight is pooled and split by the frozen epoch weights.'
      : 'The pool did not report an accounting mode for this account.',
);

const poolLabel = $derived(
  poolStatus === 'ok'
    ? 'Online'
    : poolStatus === 'degraded'
      ? 'Degraded'
      : poolStatus === 'offline'
        ? 'Offline'
        : 'Not reported',
);

const contactLine = $derived(
  data.rigsError
    ? 'Rig contact is unavailable.'
    : rigs.length === 0
      ? 'No rig has connected yet.'
      : contact
        ? `Last contact ${formatTimestamp(contact)}.`
        : 'No rig has reported contact yet.',
);

type NextAction = { label: string; href: string; variant: 'default' | 'outline' };

const nextActions = $derived.by((): NextAction[] => {
  const actions: NextAction[] = [];
  if (data.rigsError) {
    actions.push({ label: 'Retry dashboard', href: '/dashboard', variant: 'outline' });
  } else if (active.length === 0) {
    actions.push({ label: 'Create a Rig ID', href: '/rigs', variant: 'default' });
    actions.push({ label: 'Install the miner', href: '/download', variant: 'outline' });
  } else {
    actions.push({ label: 'Manage rigs', href: '/rigs', variant: 'outline' });
  }
  if (data.modeError || data.accountingMode === null) {
    actions.push({ label: 'Review accounting mode', href: '/payouts', variant: 'outline' });
  } else {
    actions.push({ label: 'Open payouts', href: '/payouts', variant: 'outline' });
  }
  return actions;
});

const column = columnHelper<Rig>();

const columns: DataTableColumn<Rig>[] = [
  column.display({
    id: 'name',
    header: 'Name',
    cell: (ctx) => ctx.row.original.name,
  }),
  column.display({
    id: 'state',
    header: 'State',
    cell: (ctx) => rigStateLabel(ctx.row.original),
  }),
  column.display({
    id: 'contact',
    header: 'Last contact',
    cell: (ctx) =>
      ctx.row.original.lastSeenAt ? formatTimestamp(ctx.row.original.lastSeenAt) : 'Never',
  }),
  column.display({
    id: 'created',
    header: 'Created',
    cell: (ctx) => formatTimestamp(ctx.row.original.createdAt),
  }),
];
</script>

<svelte:head>
	<title>Dashboard · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet emptyRigs()}
	<p class="text-sm text-muted-foreground">
		No rigs yet. Create a Rig ID, then start the miner with that ID.
	</p>
{/snippet}

<PageHeader
	title="Dashboard"
	description={`Signed in as @${username}. Account, pool, and rig state from the last pool response.`}
>
	{#if data.account.role === 'admin'}
		<Button href="/ops" variant="outline">Open operations</Button>
	{/if}
	<Button href="/rigs" variant={active.length === 0 && !data.rigsError ? 'default' : 'outline'}>
		{active.length === 0 && !data.rigsError ? 'Create a rig' : 'Manage rigs'}
	</Button>
</PageHeader>

{#if data.overviewError}
	<div class="mt-6">
		<ApiFailureNote failure={data.overviewError} title="Account overview unavailable" />
	</div>
{/if}

<section class="mt-8 grid gap-8 lg:grid-cols-2" aria-label="Account and pool state">
	<div>
		<h2 class="text-sm font-medium text-foreground">Account</h2>
		<dl class="mt-3 divide-y divide-border border-y border-border text-sm">
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Username</dt>
				<dd class="text-right font-medium text-foreground">{username}</dd>
			</div>
			{#if displayName}
				<div class="flex items-baseline justify-between gap-6 py-3">
					<dt class="text-muted-foreground">Display name</dt>
					<dd class="text-right text-foreground">{displayName}</dd>
				</div>
			{/if}
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Role</dt>
				<dd class="text-right text-foreground">{role}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Account created</dt>
				<dd class="text-right text-foreground">{formatTimestamp(memberSince)}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Session expires</dt>
				<dd class="text-right text-foreground">{formatTimestamp(sessionExpires)}</dd>
			</div>
		</dl>
	</div>

	<div>
		<h2 class="text-sm font-medium text-foreground">Pool</h2>
		<dl class="mt-3 divide-y divide-border border-y border-border text-sm">
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Status</dt>
				<dd class="text-right text-foreground">
					<span class="inline-flex items-center gap-2">
						<span
							class="size-1.5 rounded-full {poolStatus === 'ok'
								? 'bg-primary'
								: poolStatus === 'degraded'
									? 'bg-foreground'
									: poolStatus === 'offline'
										? 'bg-destructive'
										: 'bg-muted-foreground'}"
							aria-hidden="true"
						></span>
						{poolLabel}
					</span>
				</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Version</dt>
				<dd class="text-right text-foreground">{poolVersion ?? 'Not reported'}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Environment</dt>
				<dd class="text-right text-foreground">{poolEnvironment ?? 'Not reported'}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Read at</dt>
				<dd class="text-right text-foreground">{formatTimestamp(data.fetchedAt)}</dd>
			</div>
		</dl>
	</div>
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="dashboard-rigs">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<div>
			<h2 id="dashboard-rigs" class="text-sm font-medium text-foreground">Rigs</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{#if data.rigsError}
					The pool did not return this account's rig list.
				{:else if rigs.length === 0}
					No rigs yet.
				{:else if active.length === 0}
					No active rigs. {revoked.length} revoked. {contactLine}
				{:else}
					{active.length === 1 ? 'One active rig' : `${active.length} active rigs`}{revoked.length > 0
						? `, ${revoked.length} revoked`
						: ''}. {contactLine}
				{/if}
			</p>
		</div>
		{#if rigs.length > 0}
			<a
				href="/rigs"
				class="text-sm font-medium text-primary underline-offset-4 hover:underline"
			>
				All rigs
			</a>
		{/if}
	</div>

	{#if data.rigsError}
		<div class="mt-4">
			<ApiFailureNote failure={data.rigsError} title="Rig list unavailable" />
		</div>
	{:else}
		<div class="mt-4">
			<DataTable
				data={rigs.slice(0, 6)}
				{columns}
				label="Rigs on this account"
				empty={emptyRigs}
			/>
		</div>
	{/if}
</section>

<section class="mt-10 grid gap-8 border-t border-border pt-6 lg:grid-cols-2" aria-label="Mining mode and next steps">
	<div>
		<h2 class="text-sm font-medium text-foreground">Mining mode</h2>
		{#if data.modeError}
			<div class="mt-3">
				<ApiFailureNote failure={data.modeError} title="Mode unavailable" />
			</div>
		{:else}
			<p class="mt-3 text-lg font-medium text-foreground">{modeLabel}</p>
			<p class="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{modeDetail}</p>
			<a
				href="/payouts#accounting-mode"
				class="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
			>
				Change accounting mode
			</a>
		{/if}
	</div>

	<div>
		<h2 class="text-sm font-medium text-foreground">Next steps</h2>
		<div class="mt-3 flex flex-wrap gap-2">
			{#each nextActions as action (action.label)}
				<Button href={action.href} variant={action.variant}>{action.label}</Button>
			{/each}
		</div>
		{#if active.length === 0 && !data.rigsError}
			<p class="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
				A Rig ID is the only credential the miner uses. It is shown once when you create it.
			</p>
		{/if}
	</div>
</section>
