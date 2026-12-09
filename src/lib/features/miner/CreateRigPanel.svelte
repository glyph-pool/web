<script lang="ts">
import type { SubmitFunction } from '@sveltejs/kit';
import { enhance } from '$app/forms';
import { Button } from '$lib/components/ui/button/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';
import ApiFailureNote from './ApiFailureNote.svelte';
import type { RigActionFailure } from './types';
import { MAX_RIG_NAME_LENGTH } from './validation';

let {
  submit,
  busy = false,
  error = null,
}: {
  submit: SubmitFunction;
  busy?: boolean;
  error?: RigActionFailure | null;
} = $props();
</script>

<section
	id="create-rig"
	class="pixel-frame bg-ink-900/40 p-5 sm:p-6"
	aria-labelledby="create-rig-title"
>
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<p class="eyebrow">New rig</p>
			<h2
				id="create-rig-title"
				class="mt-2 font-display text-xl tracking-[-0.02em] text-bone-50"
			>
				Create a Rig ID
			</h2>
		</div>
		<span class="flex gap-1" aria-hidden="true">
			<span class="size-1.5 bg-bone-50"></span>
			<span class="size-1.5 bg-bone-300"></span>
			<span class="size-1.5 bg-line-strong"></span>
		</span>
	</div>

	<p class="mt-3 max-w-xl text-sm leading-relaxed text-bone-300">
		Name the machine, then let the pool generate its credential. The Rig ID is shown once and is
		the only thing the miner needs — no account password and no miner login.
	</p>

	<form
		method="POST"
		action="?/create"
		use:enhance={submit}
		class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
	>
		<input type="hidden" name="intent" value="create" />
		<div class="flex min-w-0 flex-1 flex-col gap-2">
			<Label for="rig-name">rig name</Label>
			<Input
				id="rig-name"
				name="name"
				maxlength={MAX_RIG_NAME_LENGTH}
				required
				autocomplete="off"
				spellcheck="false"
				placeholder="basement-01"
			/>
		</div>
		<Button type="submit" disabled={busy} class="shrink-0">
			{busy ? 'creating…' : 'create rig'}
		</Button>
	</form>

	{#if error}
		<ApiFailureNote failure={error} title="Rig creation failed" class="mt-4" />
	{/if}
</section>
