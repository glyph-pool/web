<script lang="ts">
import PageHeader from '$lib/components/PageHeader.svelte';
import StatusSprite from '$lib/components/StatusSprite.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '$lib/components/ui/card/index.js';
import { formatTimestamp } from '$lib/features/miner/format';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Settings — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Settings"
	title="Account settings"
	description="Your pool account and web session. Rig credentials belong to each rig, not to a miner login."
>
	<Badge variant="outline">{data.account.role}</Badge>
</PageHeader>

<section class="mt-8 grid gap-4 lg:grid-cols-2" aria-label="Account and session">
	<Card>
		<CardHeader>
			<CardTitle>Account</CardTitle>
			<CardDescription>Identity reported by the pool session.</CardDescription>
		</CardHeader>
		<CardContent>
			<dl class="divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">username</dt>
					<dd class="truncate text-right text-bone-100">{data.account.username}</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">role</dt>
					<dd class="text-right text-bone-100">{data.account.role}</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">account created</dt>
					<dd class="text-right text-bone-100 tabular-nums">
						{formatTimestamp(data.account.createdAt)}
					</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">credential</dt>
					<dd class="text-right text-bone-100">web session cookie</dd>
				</div>
			</dl>
		</CardContent>
	</Card>

	<Card>
		<CardHeader>
			<CardTitle>Session</CardTitle>
			<CardDescription>Verified by the pool on every app load.</CardDescription>
		</CardHeader>
		<CardContent>
			<div class="flex items-center gap-2 border-b border-line pb-3">
				<StatusSprite state="online" />
				<span class="font-mono text-[10px] tracking-[0.14em] text-bone-300 uppercase">
					session active
				</span>
			</div>
			<dl class="divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">expires</dt>
					<dd class="text-right text-bone-100 tabular-nums">
						{formatTimestamp(data.sessionExpiresAt)}
					</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">transport</dt>
					<dd class="text-right text-bone-100">HttpOnly · same-origin</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 py-2.5">
					<dt class="text-bone-500 uppercase">revocation</dt>
					<dd class="text-right text-bone-300">administrative</dd>
				</div>
			</dl>
			<p class="mt-4 text-sm leading-relaxed text-bone-300">
				Sign out from the account menu in the sidebar or mobile header. The browser never reads
				or stores a session token.
			</p>
		</CardContent>
	</Card>
</section>

<section class="mt-4 grid gap-4 lg:grid-cols-2" aria-label="Rig authentication and preferences">
	<Card>
		<CardHeader>
			<CardTitle>Rig authentication</CardTitle>
			<CardDescription>Rig IDs are the only miner credential.</CardDescription>
		</CardHeader>
		<CardContent>
			<p class="text-sm leading-relaxed text-bone-300">
				Create and manage Rig IDs under
				<a
					href="/rigs"
					class="text-bone-50 underline decoration-line-strong underline-offset-4 hover:decoration-bone-500"
				>
					Rigs
				</a>. A miner does not use an account password, and there is no miner-level sign-up or
				session. A Rig ID is a secret: the pool shows it once and stores only its hash.
			</p>
		</CardContent>
	</Card>

	<Card>
		<CardHeader>
			<CardTitle>Preferences</CardTitle>
			<CardDescription>No self-service preferences are exposed by the pool API.</CardDescription>
		</CardHeader>
		<CardContent>
			<p class="text-sm leading-relaxed text-bone-300">
				This page does not simulate toggles. Password changes, display-name changes, and session
				revocation remain administrative actions until the pool adds authenticated endpoints for
				them. When added, their real state and errors will appear here.
			</p>
		</CardContent>
	</Card>
</section>
