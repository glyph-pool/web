<script lang="ts">
import type { SubmitFunction } from '@sveltejs/kit';
import { toast } from 'svelte-sonner';
import { applyAction } from '$app/forms';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import EmptyState from '$lib/components/EmptyState.svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
import RigIdReveal from '$lib/components/rigs/RigIdReveal.svelte';
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import ApiFailureNote from '$lib/features/miner/ApiFailureNote.svelte';
import CreateRigPanel from '$lib/features/miner/CreateRigPanel.svelte';
import { pluralize } from '$lib/features/miner/format';
import RigCard from '$lib/features/miner/RigCard.svelte';
import type { RigActionFailure, RigActionIntent, RigActionResult } from '$lib/features/miner/types';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

type Reveal = {
  token: string;
  rigId: string;
  rigName: string;
  intent: 'create' | 'rotate';
};

let reveal = $state<Reveal | null>(null);
let hiddenToken = $state<string | null>(null);
let clientFailure = $state<RigActionFailure | null>(null);
let pending = $state<{ intent: RigActionIntent; rigId: string | null } | null>(null);

const formResult = $derived((page.form ?? null) as RigActionResult | null);
const formFailure = $derived(formResult && !formResult.ok ? formResult : null);
const formReveal = $derived.by((): Reveal | null => {
  const form = formResult;
  if (!form?.ok) return null;
  if (form.intent !== 'create' && form.intent !== 'rotate') return null;
  return {
    token: form.token,
    rigId: form.rig.id,
    rigName: form.rig.name,
    intent: form.intent,
  };
});
const activeReveal = $derived.by(() => {
  const candidate = reveal ?? formReveal;
  return candidate && candidate.token !== hiddenToken ? candidate : null;
});

const rigs = $derived(data.rigs);
const activeCount = $derived(rigs.filter((rig) => rig.revokedAt === null).length);
const busyCreate = $derived(pending?.intent === 'create');

function failureFor(intent: RigActionIntent, rigId: string | null): RigActionFailure | null {
  if (pending !== null) return null;
  if (clientFailure && clientFailure.intent === intent && clientFailure.rigId === rigId) {
    return clientFailure;
  }
  if (formFailure && formFailure.intent === intent && formFailure.rigId === rigId) {
    return formFailure;
  }
  return null;
}

function isRigBusy(rigId: string): boolean {
  return pending !== null && pending.rigId === rigId;
}

function hideReveal(): void {
  if (activeReveal) hiddenToken = activeReveal.token;
  reveal = null;
}

const enhanceRigAction: SubmitFunction = ({ formData }) => {
  const rawIntent = formData.get('intent');
  const intent: RigActionIntent =
    rawIntent === 'rename' || rawIntent === 'rotate' || rawIntent === 'revoke'
      ? rawIntent
      : 'create';
  const rawRigId = formData.get('rigId');
  const rigId = typeof rawRigId === 'string' ? rawRigId : null;

  pending = { intent, rigId };
  clientFailure = null;

  return async ({ result, update }) => {
    try {
      if (result.type === 'redirect') {
        await goto(result.location);
        return;
      }

      if (result.type === 'error') {
        clientFailure = {
          ok: false,
          intent,
          rigId,
          error: result.error?.message ?? 'The request failed. Try again.',
          code: `http_${result.status ?? 500}`,
          status: result.status ?? 500,
          requestId: null,
          retryAfterSeconds: null,
        };
        return;
      }

      const payload = result.data as RigActionResult | undefined;
      if (result.type === 'failure' || !payload || payload.ok !== true) {
        clientFailure =
          payload && payload.ok === false
            ? payload
            : {
                ok: false,
                intent,
                rigId,
                error: 'The action returned an unexpected response. Try again.',
                code: 'invalid_action_response',
                status: 500,
                requestId: null,
                retryAfterSeconds: null,
              };
        await applyAction(result);
        return;
      }

      if (payload.intent === 'create' || payload.intent === 'rotate') {
        reveal = {
          token: payload.token,
          rigId: payload.rig.id,
          rigName: payload.rig.name,
          intent: payload.intent,
        };
        hiddenToken = null;
      } else if (payload.intent === 'revoke' && reveal?.rigId === payload.rigId) {
        reveal = null;
      }

      clientFailure = null;
      toast.success(payload.message);
      await applyAction(result);
      await update();
    } finally {
      pending = null;
    }
  };
};
</script>

<svelte:head>
	<title>Rigs — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Rigs"
	title="Rigs"
	description="Create a Rig ID once, then configure the miner with that ID only. The miner never uses an account password or a separate miner login."
>
	<Badge variant="outline">
		{data.rigsError ? 'unavailable' : pluralize(rigs.length, 'rig')}
	</Badge>
</PageHeader>

<CreateRigPanel
	submit={enhanceRigAction}
	busy={busyCreate}
	error={failureFor('create', null)}
/>

{#if activeReveal}
	<div class="mt-8">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="eyebrow">
				{activeReveal.intent === 'rotate' ? 'New Rig ID' : 'Rig ID'} · {activeReveal.rigName}
			</p>
			<Button variant="ghost" size="sm" onclick={hideReveal}>hide</Button>
		</div>
		<RigIdReveal class="mt-3" rigId={activeReveal.token} />
		<Alert class="mt-4" variant="destructive">
			<AlertTitle>Treat the Rig ID as a secret</AlertTitle>
			<AlertDescription>
				Anyone holding this ID can connect as “{activeReveal.rigName}”. The pool stores only a
				hash, so it cannot reveal the ID again. If it leaks or is lost, rotate the rig to issue
				a replacement.
			</AlertDescription>
		</Alert>
	</div>
{/if}

<section class="mt-10" aria-labelledby="rig-inventory">
	<div class="flex flex-wrap items-baseline justify-between gap-3">
		<h2 id="rig-inventory" class="eyebrow">Rig inventory</h2>
		{#if !data.rigsError && rigs.length > 0}
			<p class="font-mono text-[10px] tracking-[0.1em] text-bone-500 uppercase">
				{activeCount} active · {rigs.length - activeCount} revoked
			</p>
		{/if}
	</div>

	{#if data.rigsError}
		<div class="mt-4">
			<ApiFailureNote failure={data.rigsError} title="Rig inventory unavailable" />
			<EmptyState
				class="mt-4"
				label="Rig inventory"
				title="Could not read rigs"
				description="The pool API did not return this account's rig list. Nothing is shown in its place."
			>
				<Button href="/rigs" variant="outline">Retry</Button>
			</EmptyState>
		</div>
	{:else if rigs.length === 0}
		<EmptyState
			class="mt-4"
			label="Rig inventory"
			title="No rigs yet"
			description="Create a rig above to issue the first Rig ID. The pool reports last contact and credential state here; a live online flag and miner version appear only when the API provides them."
		/>
	{:else}
		<ul class="mt-4 flex flex-col gap-4">
			{#each rigs as rig (rig.id)}
				<li>
					<RigCard
						{rig}
						submit={enhanceRigAction}
						busy={isRigBusy(rig.id)}
						error={failureFor('rename', rig.id) ??
							failureFor('rotate', rig.id) ??
							failureFor('revoke', rig.id)}
					/>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="mt-10" aria-labelledby="rig-lifecycle">
	<h2 id="rig-lifecycle" class="eyebrow">Rig lifecycle</h2>
	<ol class="mt-4 divide-y divide-line border-y border-line">
		<li class="grid gap-3 py-5 sm:grid-cols-[auto_1fr] sm:gap-6">
			<span class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">01</span>
			<div>
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Create a Rig ID</h3>
				<p class="mt-2 max-w-2xl text-sm leading-relaxed text-bone-300">
					The pool generates the ID and returns it exactly once. Store it in the miner
					configuration; the dashboard cannot show it again.
				</p>
			</div>
		</li>
		<li class="grid gap-3 py-5 sm:grid-cols-[auto_1fr] sm:gap-6">
			<span class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">02</span>
			<div>
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Connect the miner</h3>
				<p class="mt-2 max-w-2xl text-sm leading-relaxed text-bone-300">
					The miner authenticates with the Rig ID only. No account password is entered into
					the miner, and no separate miner registration exists.
				</p>
			</div>
		</li>
		<li class="grid gap-3 py-5 sm:grid-cols-[auto_1fr] sm:gap-6">
			<span class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">03</span>
			<div>
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Observe the rig</h3>
				<p class="mt-2 max-w-2xl text-sm leading-relaxed text-bone-300">
					Last contact and credential state are reported by the pool. A live online or
					offline flag and the miner version are shown as unavailable until the API reports
					them — never as zero.
				</p>
			</div>
		</li>
		<li class="grid gap-3 py-5 sm:grid-cols-[auto_1fr] sm:gap-6">
			<span class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">04</span>
			<div>
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Rotate or revoke</h3>
				<p class="mt-2 max-w-2xl text-sm leading-relaxed text-bone-300">
					Rotating issues a new one-time ID and invalidates the old one. Revoking disconnects
					the rig and keeps the credential tombstoned; the ledger retains its history.
				</p>
			</div>
		</li>
	</ol>
</section>
