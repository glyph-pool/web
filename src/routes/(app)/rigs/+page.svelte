<script lang="ts">
import type { ActionResult, SubmitFunction } from '@sveltejs/kit';
import { renderComponent } from '@tanstack/svelte-table';
import { toast } from 'svelte-sonner';
import { applyAction, enhance } from '$app/forms';
import { goto } from '$app/navigation';
import { columnHelper, DataTable, type DataTableColumn } from '$lib/components/data-table/index.js';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Button } from '$lib/components/ui/button/index.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '$lib/components/ui/dialog/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import { formatTimestamp } from '$lib/features/miner/format';
import RigActions from '$lib/features/miner/RigActions.svelte';
import RigCredential from '$lib/features/miner/RigCredential.svelte';
import RigStateBadge from '$lib/features/miner/RigStateBadge.svelte';
import type {
  Rig,
  RigActionFailure,
  RigActionIntent,
  RigActionResult,
  RigActionSuccess,
} from '$lib/features/miner/types.js';
import { MAX_RIG_NAME_LENGTH } from '$lib/features/miner/validation';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

type Reveal = { rig: Rig; token: string; intent: 'create' | 'rotate' };

let createOpen = $state(false);
let reveal = $state<Reveal | null>(null);
let renameTarget = $state<Rig | null>(null);
let rotateTarget = $state<Rig | null>(null);
let revokeTarget = $state<Rig | null>(null);
let pending = $state<RigActionIntent | null>(null);
let actionError = $state<RigActionFailure | null>(null);

const rigs = $derived(data.rigs);
const activeCount = $derived(rigs.filter((rig) => rig.revokedAt === null).length);

function resetError(): void {
  actionError = null;
}

function openCreate(): void {
  resetError();
  createOpen = true;
}

function openRename(rig: Rig): void {
  resetError();
  renameTarget = rig;
}

function openRotate(rig: Rig): void {
  resetError();
  rotateTarget = rig;
}

function openRevoke(rig: Rig): void {
  resetError();
  revokeTarget = rig;
}

function failureFromError(
  result: Extract<ActionResult, { type: 'error' }>,
  intent: RigActionIntent,
  rigId: string | null,
): RigActionFailure {
  return {
    ok: false,
    intent,
    rigId,
    error: 'The request failed before the pool answered. Try again.',
    code: `http_${result.status ?? 500}`,
    status: result.status ?? 500,
    requestId: null,
    retryAfterSeconds: null,
  };
}

function invalidResponse(intent: RigActionIntent, rigId: string | null): RigActionFailure {
  return {
    ok: false,
    intent,
    rigId,
    error: 'The action returned a response this page could not read. Reload and try again.',
    code: 'invalid_action_response',
    status: 500,
    requestId: null,
    retryAfterSeconds: null,
  };
}

const submit: SubmitFunction = ({ formData }) => {
  const rawIntent = formData.get('intent');
  const intent: RigActionIntent =
    rawIntent === 'rename' || rawIntent === 'rotate' || rawIntent === 'revoke'
      ? rawIntent
      : 'create';
  const rawRigId = formData.get('rigId');
  const rigId = typeof rawRigId === 'string' ? rawRigId : null;

  pending = intent;
  resetError();

  return async ({ result, update }) => {
    try {
      if (result.type === 'redirect') {
        await goto(result.location);
        return;
      }

      if (result.type === 'error') {
        actionError = failureFromError(result, intent, rigId);
        return;
      }

      if (
        result.type === 'failure' ||
        !result.data ||
        (result.data as RigActionResult).ok !== true
      ) {
        const payload = result.data as RigActionResult | undefined;
        actionError = payload && payload.ok === false ? payload : invalidResponse(intent, rigId);
        await applyAction(result);
        return;
      }

      const payload = result.data as RigActionSuccess;
      if (payload.intent === 'create') {
        createOpen = false;
        reveal = { rig: payload.rig, token: payload.token, intent: 'create' };
      } else if (payload.intent === 'rotate') {
        rotateTarget = null;
        reveal = { rig: payload.rig, token: payload.token, intent: 'rotate' };
      } else if (payload.intent === 'rename') {
        renameTarget = null;
      } else if (payload.intent === 'revoke') {
        revokeTarget = null;
      }

      actionError = null;
      toast.success(payload.message);
      await applyAction(result);
      await update({ reset: false });
    } finally {
      pending = null;
    }
  };
};

const column = columnHelper<Rig>();

const columns: DataTableColumn<Rig>[] = [
  column.display({
    id: 'name',
    header: 'Name',
    cell: (ctx) => ctx.row.original.name,
  }),
  column.display({
    id: 'prefix',
    header: 'Rig ID prefix',
    cell: (ctx) => ctx.row.original.tokenPrefix,
  }),
  column.display({
    id: 'state',
    header: 'State',
    cell: (ctx) => renderComponent(RigStateBadge, { rig: ctx.row.original }),
  }),
  column.display({
    id: 'lastSeen',
    header: 'Last contact',
    cell: (ctx) =>
      ctx.row.original.lastSeenAt ? formatTimestamp(ctx.row.original.lastSeenAt) : 'Never',
  }),
  column.display({
    id: 'created',
    header: 'Created',
    cell: (ctx) => formatTimestamp(ctx.row.original.createdAt),
  }),
  column.display({
    id: 'rotated',
    header: 'Rotated',
    cell: (ctx) =>
      ctx.row.original.rotatedAt ? formatTimestamp(ctx.row.original.rotatedAt) : 'No',
  }),
  column.display({
    id: 'actions',
    header: '',
    cell: (ctx) =>
      renderComponent(RigActions, {
        rig: ctx.row.original,
        onRename: openRename,
        onRotate: openRotate,
        onRevoke: openRevoke,
      }),
  }),
];
</script>

<svelte:head>
	<title>Rigs · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet emptyRigs()}
	<p class="text-sm text-muted-foreground">
		No rigs yet. Create a Rig ID, then start the miner with that ID.
	</p>
{/snippet}

<PageHeader
	title="Rigs"
	description="Create a Rig ID for each machine and start the miner with it. Mining does not use your account password."
>
	<Button onclick={openCreate}>Create rig</Button>
</PageHeader>

{#if data.rigsError}
	<div class="mt-6">
		<ApiFailureNote failure={data.rigsError} title="Rig list unavailable" />
		<div class="mt-3">
			<Button href="/rigs" variant="outline">Retry</Button>
		</div>
	</div>
{:else}
	<section class="mt-8" aria-labelledby="rig-list">
		<div class="flex flex-wrap items-baseline justify-between gap-3">
			<h2 id="rig-list" class="text-sm font-medium text-foreground">
				{activeCount === 1 ? 'One active rig' : `${activeCount} active rigs`}
			</h2>
			{#if rigs.length > 0}
				<p class="text-sm text-muted-foreground">
					Last contact comes from the miner. The pool does not report a live online flag.
				</p>
			{/if}
		</div>
		<div class="mt-3">
			<DataTable data={rigs} {columns} label="Rigs on this account" empty={emptyRigs} />
		</div>
	</section>
{/if}

<Dialog bind:open={createOpen} onOpenChange={(open) => { if (!open) { createOpen = false; resetError(); } }}>
	<DialogContent>
		<DialogHeader>
			<DialogTitle>Create a rig</DialogTitle>
			<DialogDescription>
				Name the machine. The pool issues a Rig ID once and stores only its hash.
			</DialogDescription>
		</DialogHeader>
		<form method="POST" action="?/create" use:enhance={submit} class="space-y-4">
			<input type="hidden" name="intent" value="create" />
			<div class="space-y-2">
				<Label for="new-rig-name">Rig name</Label>
				<Input
					id="new-rig-name"
					name="name"
					maxlength={MAX_RIG_NAME_LENGTH}
					required
					autocomplete="off"
					spellcheck="false"
					placeholder="Basement 01"
				/>
			</div>
			{#if actionError?.intent === 'create'}
				<ApiFailureNote failure={actionError} title="Rig not created" />
			{/if}
			<DialogFooter>
				<Button type="button" variant="outline" onclick={() => (createOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" disabled={pending === 'create'}>
					{pending === 'create' ? 'Creating…' : 'Create rig'}
				</Button>
			</DialogFooter>
		</form>
	</DialogContent>
</Dialog>

<Dialog
	open={renameTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			renameTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if renameTarget}
			<DialogHeader>
				<DialogTitle>Rename rig</DialogTitle>
				<DialogDescription>The new name appears on this account only.</DialogDescription>
			</DialogHeader>
			<form method="POST" action="?/rename" use:enhance={submit} class="space-y-4">
				<input type="hidden" name="intent" value="rename" />
				<input type="hidden" name="rigId" value={renameTarget.id} />
				<div class="space-y-2">
					<Label for="rename-rig-name">Rig name</Label>
					<Input
						id="rename-rig-name"
						name="name"
						value={renameTarget.name}
						maxlength={MAX_RIG_NAME_LENGTH}
						required
						autocomplete="off"
						spellcheck="false"
					/>
				</div>
				{#if actionError?.intent === 'rename'}
					<ApiFailureNote failure={actionError} title="Rig not renamed" />
				{/if}
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (renameTarget = null)}>
						Cancel
					</Button>
					<Button type="submit" disabled={pending === 'rename'}>
						{pending === 'rename' ? 'Saving…' : 'Save name'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>

<Dialog
	open={rotateTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			rotateTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if rotateTarget}
			<DialogHeader>
				<DialogTitle>Rotate the Rig ID?</DialogTitle>
				<DialogDescription>
					{rotateTarget.name} gets a new Rig ID. The current one stops working and the miner
					must be updated.
				</DialogDescription>
			</DialogHeader>
			{#if actionError?.intent === 'rotate'}
				<ApiFailureNote failure={actionError} title="Rig ID not rotated" />
			{/if}
			<form method="POST" action="?/rotate" use:enhance={submit}>
				<input type="hidden" name="intent" value="rotate" />
				<input type="hidden" name="rigId" value={rotateTarget.id} />
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (rotateTarget = null)}>
						Cancel
					</Button>
					<Button type="submit" disabled={pending === 'rotate'}>
						{pending === 'rotate' ? 'Rotating…' : 'Rotate Rig ID'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>

<Dialog
	open={revokeTarget !== null}
	onOpenChange={(open) => {
		if (!open) {
			revokeTarget = null;
			resetError();
		}
	}}
>
	<DialogContent>
		{#if revokeTarget}
			<DialogHeader>
				<DialogTitle>Revoke this rig?</DialogTitle>
				<DialogDescription>
					{revokeTarget.name} can no longer authenticate. The rig stays in the list for
					history, and this cannot be undone.
				</DialogDescription>
			</DialogHeader>
			{#if actionError?.intent === 'revoke'}
				<ApiFailureNote failure={actionError} title="Rig not revoked" />
			{/if}
			<form method="POST" action="?/revoke" use:enhance={submit}>
				<input type="hidden" name="intent" value="revoke" />
				<input type="hidden" name="rigId" value={revokeTarget.id} />
				<DialogFooter>
					<Button type="button" variant="outline" onclick={() => (revokeTarget = null)}>
						Keep rig
					</Button>
					<Button type="submit" variant="destructive" disabled={pending === 'revoke'}>
						{pending === 'revoke' ? 'Revoking…' : 'Revoke rig'}
					</Button>
				</DialogFooter>
			</form>
		{/if}
	</DialogContent>
</Dialog>

<Dialog
	open={reveal !== null}
	onOpenChange={(open) => {
		if (!open) reveal = null;
	}}
>
	<DialogContent>
		{#if reveal}
			<DialogHeader>
				<DialogTitle>
					{reveal.intent === 'create' ? 'Rig ID created' : 'New Rig ID issued'}
				</DialogTitle>
				<DialogDescription>
					Copy this ID now. {reveal.rig.name} needs it in the miner configuration, and the pool
					cannot show it again.
				</DialogDescription>
			</DialogHeader>
			<RigCredential rigId={reveal.token} label={`Rig ID for ${reveal.rig.name}`} />
			<p class="text-sm leading-relaxed text-muted-foreground">
				Anyone with this ID can connect as {reveal.rig.name}. If it leaks, rotate the rig to issue
				a replacement.
			</p>
			<DialogFooter>
				<Button variant="outline" onclick={() => (reveal = null)}>Done</Button>
			</DialogFooter>
		{/if}
	</DialogContent>
</Dialog>
