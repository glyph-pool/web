<script lang="ts">
import { enhance } from '$app/forms';
import { page } from '$app/state';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import ActionNote from '$lib/features/ledger/ActionNote.svelte';
import { enhanceLedgerForm } from '$lib/features/ledger/enhance.js';
import type { PayoutActionResult } from '$lib/features/ledger/types.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatTimestamp } from '$lib/features/miner/format';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

const formResult = $derived((page.form ?? null) as PayoutActionResult | null);
const accountingModeLabel = $derived(
  data.accountingMode === 'solo'
    ? 'Solo'
    : data.accountingMode === 'pplns'
      ? 'PPLNS'
      : 'Not reported',
);
</script>

<svelte:head>
	<title>Settings · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	title="Settings"
	description="Your pool account, web session, and accounting mode."
>
	<Badge variant="outline">{data.account.role}</Badge>
</PageHeader>

<section class="mt-8 grid gap-8 lg:grid-cols-2" aria-label="Account and session">
	<div>
		<h2 class="text-sm font-medium text-foreground">Account</h2>
		<dl class="mt-3 divide-y divide-border border-y border-border text-sm">
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Username</dt>
				<dd class="text-right font-medium text-foreground">{data.account.username}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Role</dt>
				<dd class="text-right text-foreground">{data.account.role}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Account created</dt>
				<dd class="text-right text-foreground">{formatTimestamp(data.account.createdAt)}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Web credential</dt>
				<dd class="text-right text-foreground">Session cookie</dd>
			</div>
		</dl>
	</div>

	<div>
		<h2 class="text-sm font-medium text-foreground">Session</h2>
		<dl class="mt-3 divide-y divide-border border-y border-border text-sm">
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">State</dt>
				<dd class="text-right text-foreground">Active</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Expires</dt>
				<dd class="text-right text-foreground">{formatTimestamp(data.sessionExpiresAt)}</dd>
			</div>
			<div class="flex items-baseline justify-between gap-6 py-3">
				<dt class="text-muted-foreground">Transport</dt>
				<dd class="text-right text-foreground">HttpOnly, same-origin</dd>
			</div>
		</dl>
		<p class="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
			Sign out from the account menu in the sidebar or mobile header. The browser never reads or
			stores a session token.
		</p>
	</div>
</section>

<section class="mt-10 border-t border-border pt-6" id="settings-mode">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 class="text-sm font-medium text-foreground">Accounting mode</h2>
		<p class="text-sm text-muted-foreground">Current: {accountingModeLabel}</p>
	</div>
	<p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
		The account default applies where a rig has no override. Solo pays imported revenue for a
		bound identity to that identity only. PPLNS pools confirmed weight and splits imported revenue
		by the frozen epoch weights. Neither mode creates revenue.
	</p>

	{#if data.modeError}
		<div class="mt-3">
			<ApiFailureNote failure={data.modeError} title="Mode unavailable" />
		</div>
	{:else}
		{#if formResult}
			<div class="mt-3">
				<ActionNote result={formResult} successTitle="Mode saved" />
			</div>
		{/if}
		<form method="POST" action="?/mode" use:enhance={enhanceLedgerForm} class="mt-4 space-y-4">
			<fieldset class="min-w-0">
				<legend class="text-sm font-medium text-foreground">Account default</legend>
				<div class="mt-2 grid gap-2 sm:grid-cols-2">
					<label class="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
						<input
							type="radio"
							name="mode"
							value="pplns"
							class="mt-1 accent-primary"
							checked={data.accountingMode !== 'solo'}
						/>
						<span>
							<span class="block font-medium text-foreground">PPLNS</span>
							<span class="mt-0.5 block text-muted-foreground">
								Pooled confirmed weight, split by frozen epoch weights.
							</span>
						</span>
					</label>
					<label class="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
						<input
							type="radio"
							name="mode"
							value="solo"
							class="mt-1 accent-primary"
							checked={data.accountingMode === 'solo'}
						/>
						<span>
							<span class="block font-medium text-foreground">Solo</span>
							<span class="mt-0.5 block text-muted-foreground">
								Imported revenue for a bound identity pays that identity only.
							</span>
						</span>
					</label>
				</div>
			</fieldset>
			<Button type="submit" variant="outline">Save mode</Button>
		</form>
	{/if}
</section>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="rig-credentials">
	<h2 id="rig-credentials" class="text-sm font-medium text-foreground">Rig credentials</h2>
	<div class="mt-2 grid gap-6 lg:grid-cols-2">
		<div class="space-y-3 text-sm leading-relaxed text-muted-foreground">
			<p>
				Create a Rig ID for each machine on the
				<a href="/rigs" class="font-medium text-primary underline-offset-4 hover:underline">Rigs</a>
				page. Start the miner with that ID. Mining does not use your account password.
			</p>
			<p>
				The pool shows a Rig ID once and stores only its hash. Copy it into the miner
				configuration when it appears. Rotate the rig to issue a replacement.
			</p>
			<p>
				<a href="/download" class="font-medium text-primary underline-offset-4 hover:underline">
					Install the miner
				</a>
				for the current distribution state.
			</p>
		</div>
		<div class="text-sm leading-relaxed text-muted-foreground">
			<p class="font-medium text-foreground">Profile changes</p>
			<p class="mt-2">
				Password changes, display name changes, and session revocation are not exposed by the
				pool API yet. This page does not simulate controls for them.
			</p>
		</div>
	</div>
</section>
