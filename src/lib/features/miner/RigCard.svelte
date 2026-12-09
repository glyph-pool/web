<script lang="ts">
import type { SubmitFunction } from '@sveltejs/kit';
import { enhance } from '$app/forms';
import StatusSprite from '$lib/components/StatusSprite.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';
import ApiFailureNote from './ApiFailureNote.svelte';
import { formatTimestamp, RIG_STATE_UNAVAILABLE } from './format';
import type { Rig, RigActionFailure } from './types';
import { MAX_RIG_NAME_LENGTH } from './validation';

let {
  rig,
  submit,
  busy = false,
  error = null,
}: {
  rig: Rig;
  submit: SubmitFunction;
  busy?: boolean;
  error?: RigActionFailure | null;
} = $props();

const revoked = $derived(rig.revokedAt !== null);
const renameId = $derived(`rename-${rig.id}`);
</script>

<article class="border border-line bg-ink-950" aria-labelledby={`rig-${rig.id}`}>
	<header class="flex flex-wrap items-start justify-between gap-4 border-b border-line p-4 sm:p-5">
		<div class="flex min-w-0 items-start gap-3">
			<StatusSprite state={revoked ? 'offline' : 'unknown'} class="mt-1.5" />
			<div class="min-w-0">
				<h3
					id={`rig-${rig.id}`}
					class="truncate font-display text-lg leading-tight tracking-[-0.01em] text-bone-50"
				>
					{rig.name}
				</h3>
				<p class="mt-1 font-mono text-[10px] tracking-[0.08em] text-bone-500">
					{revoked ? 'revoked' : 'live state not reported'}
				</p>
				<p class="mt-1 font-mono text-[10px] tracking-[0.06em] text-bone-500 break-all">
					credential prefix
					<span class="text-bone-300">{rig.tokenPrefix}</span>
				</p>
			</div>
		</div>
		<Badge variant={revoked ? 'outline' : 'secondary'}>{revoked ? 'revoked' : 'active'}</Badge>
	</header>

	<dl class="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
		<div class="bg-ink-950 p-4">
			<dt class="eyebrow">online state</dt>
			<dd class="mt-2 font-mono text-[11px] tracking-[0.04em] text-bone-300">
				{RIG_STATE_UNAVAILABLE}
			</dd>
		</div>
		<div class="bg-ink-950 p-4">
			<dt class="eyebrow">last seen</dt>
			<dd class="mt-2 font-mono text-[11px] tracking-[0.04em] text-bone-300 tabular-nums">
				{rig.lastSeenAt ? formatTimestamp(rig.lastSeenAt) : 'never seen'}
			</dd>
		</div>
		<div class="bg-ink-950 p-4">
			<dt class="eyebrow">miner version</dt>
			<dd class="mt-2 font-mono text-[11px] tracking-[0.04em] text-bone-300">
				{RIG_STATE_UNAVAILABLE}
			</dd>
		</div>
		<div class="bg-ink-950 p-4">
			<dt class="eyebrow">created</dt>
			<dd class="mt-2 font-mono text-[11px] tracking-[0.04em] text-bone-300 tabular-nums">
				{formatTimestamp(rig.createdAt)}
			</dd>
		</div>
	</dl>

	<div
		class="flex flex-wrap gap-x-6 gap-y-2 border-t border-line px-4 py-3 font-mono text-[10px] tracking-[0.06em] text-bone-500"
	>
		<span class="min-w-0">
			rig id <span class="text-bone-300 break-all">{rig.id}</span>
		</span>
		<span>rotated {rig.rotatedAt ? formatTimestamp(rig.rotatedAt) : 'never'}</span>
		{#if rig.revokedAt}
			<span>revoked {formatTimestamp(rig.revokedAt)}</span>
		{/if}
	</div>

	{#if error}
		<div class="border-t border-line p-4">
			<ApiFailureNote failure={error} title="Rig change failed" />
		</div>
	{/if}

	{#if revoked}
		<p class="border-t border-line px-4 py-4 text-sm leading-relaxed text-bone-300">
			This credential no longer authenticates. The rig row and its history stay in the pool
			ledger; create a new rig to reconnect a miner.
		</p>
	{:else}
		<div class="grid gap-px border-t border-line bg-line sm:grid-cols-3">
			<details class="group bg-ink-950">
				<summary
					class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 font-mono text-[10px] tracking-[0.16em] text-bone-300 uppercase transition-colors hover:bg-ink-900 hover:text-bone-50 [&::-webkit-details-marker]:hidden"
				>
					<span>rename</span>
					<span class="text-bone-500" aria-hidden="true">+</span>
				</summary>
				<form
					method="POST"
					action="?/rename"
					use:enhance={submit}
					class="flex flex-col gap-3 border-t border-line p-4"
				>
					<input type="hidden" name="intent" value="rename" />
					<input type="hidden" name="rigId" value={rig.id} />
					<div class="flex flex-col gap-2">
						<Label for={renameId}>new name</Label>
						<Input
							id={renameId}
							name="name"
							value={rig.name}
							maxlength={MAX_RIG_NAME_LENGTH}
							required
							autocomplete="off"
						/>
					</div>
					<Button type="submit" variant="outline" size="sm" disabled={busy}>
						{busy ? 'saving…' : 'save name'}
					</Button>
				</form>
			</details>

			<details class="group bg-ink-950">
				<summary
					class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 font-mono text-[10px] tracking-[0.16em] text-bone-300 uppercase transition-colors hover:bg-ink-900 hover:text-bone-50 [&::-webkit-details-marker]:hidden"
				>
					<span>rotate</span>
					<span class="text-bone-500" aria-hidden="true">+</span>
				</summary>
				<form
					method="POST"
					action="?/rotate"
					use:enhance={submit}
					class="flex flex-col gap-3 border-t border-line p-4"
				>
					<input type="hidden" name="intent" value="rotate" />
					<input type="hidden" name="rigId" value={rig.id} />
					<p class="text-xs leading-relaxed text-bone-300">
						Rotation issues a new Rig ID and invalidates this one immediately. The new ID is
						shown once.
					</p>
					<Button type="submit" variant="outline" size="sm" disabled={busy}>
						{busy ? 'rotating…' : 'rotate rig id'}
					</Button>
				</form>
			</details>

			<details class="group bg-ink-950">
				<summary
					class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 font-mono text-[10px] tracking-[0.16em] text-bone-300 uppercase transition-colors hover:bg-ink-900 hover:text-bone-50 [&::-webkit-details-marker]:hidden"
				>
					<span>revoke</span>
					<span class="text-bone-500" aria-hidden="true">+</span>
				</summary>
				<form
					method="POST"
					action="?/revoke"
					use:enhance={submit}
					class="flex flex-col gap-3 border-t border-line p-4"
				>
					<input type="hidden" name="intent" value="revoke" />
					<input type="hidden" name="rigId" value={rig.id} />
					<p class="text-xs leading-relaxed text-bone-300">
						Revocation disconnects the miner immediately. This cannot be undone for this rig;
						create a new one to reconnect.
					</p>
					<Button type="submit" variant="destructive" size="sm" disabled={busy}>
						{busy ? 'revoking…' : 'revoke rig'}
					</Button>
				</form>
			</details>
		</div>
	{/if}
</article>
