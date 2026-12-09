<script lang="ts">
import { columnHelper, DataTable, type DataTableColumn } from '$lib/components/data-table/index.js';
import {
  formatCount,
  formatUptime,
  formatUtc,
  type OpsOverview,
  type OpsRecentUser,
} from './overview.js';

let { overview, fetchedAt }: { overview: OpsOverview; fetchedAt: string } = $props();

function configured(value: boolean | null): string {
  if (value === null) return 'Not reported';
  return value ? 'Configured' : 'Not configured';
}

const recentUsers = $derived(overview.recentUsers);

const column = columnHelper<OpsRecentUser>();

const columns: DataTableColumn<OpsRecentUser>[] = [
  column.display({
    id: 'username',
    header: 'Username',
    cell: (ctx) => ctx.row.original.username ?? 'Not reported',
  }),
  column.display({
    id: 'role',
    header: 'Role',
    cell: (ctx) => ctx.row.original.role ?? 'Not reported',
  }),
  column.display({
    id: 'createdAt',
    header: 'Joined',
    cell: (ctx) => formatUtc(ctx.row.original.createdAt),
  }),
  column.display({
    id: 'banned',
    header: 'Banned',
    cell: (ctx) =>
      ctx.row.original.banned === null ? 'Not reported' : ctx.row.original.banned ? 'Yes' : 'No',
  }),
];
</script>

<section aria-labelledby="pool-overview">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="pool-overview" class="text-sm font-medium text-foreground">Pool overview</h2>
		<p class="text-sm text-muted-foreground">Read at {formatUtc(fetchedAt)}</p>
	</div>

	<dl class="mt-3 grid gap-x-8 gap-y-2 border-y border-border py-4 text-sm sm:grid-cols-2">
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Accounts</dt>
			<dd class="text-right text-foreground">
				{formatCount(overview.users.total)} total, {formatCount(overview.users.admins)} admin,
				{formatCount(overview.users.banned)} banned
			</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Active sessions</dt>
			<dd class="text-right text-foreground">{formatCount(overview.sessions.active)}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Miner profiles</dt>
			<dd class="text-right text-foreground">{formatCount(overview.miners.profiles)}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Environment</dt>
			<dd class="text-right text-foreground">{overview.system.environment ?? 'Not reported'}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Version</dt>
			<dd class="text-right text-foreground">{overview.system.version ?? 'Not reported'}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Uptime</dt>
			<dd class="text-right text-foreground">{formatUptime(overview.system.uptimeSeconds)}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Provider</dt>
			<dd class="text-right text-foreground">{configured(overview.system.providerConfigured)}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Scorer</dt>
			<dd class="text-right text-foreground">{configured(overview.system.scorerConfigured)}</dd>
		</div>
		<div class="flex items-baseline justify-between gap-6 py-1">
			<dt class="text-muted-foreground">Turnstile</dt>
			<dd class="text-right text-foreground">
				{configured(overview.system.turnstileConfigured)}
			</dd>
		</div>
	</dl>

	<div class="mt-6">
		<h3 class="text-sm font-medium text-foreground">Recent accounts</h3>
		{#if recentUsers === null}
			<p class="mt-2 text-sm text-muted-foreground">
				The pool did not return a recent account list.
			</p>
		{:else if recentUsers.length === 0}
			<p class="mt-2 text-sm text-muted-foreground">No recent accounts reported.</p>
		{:else}
			<div class="mt-3">
				<DataTable
					data={recentUsers}
					columns={columns}
					label="Recent accounts"
					dense
				/>
			</div>
		{/if}
	</div>
</section>
