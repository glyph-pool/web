<script lang="ts">
import { CheckLinearIcon as CheckIcon, CopyLinearIcon as CopyIcon } from '@solar-icons/svelte';
import { Button } from '$lib/components/ui/button/index.js';

let { rigId, label = 'Rig ID' }: { rigId: string; label?: string } = $props();

let copied = $state(false);
let copyFailed = $state(false);

async function copy(): Promise<void> {
  copyFailed = false;
  try {
    await navigator.clipboard.writeText(rigId);
    copied = true;
    window.setTimeout(() => (copied = false), 2_000);
  } catch {
    copied = false;
    copyFailed = true;
  }
}
</script>

<div class="rounded-md border border-border bg-muted/40 p-4">
	<p class="text-sm font-medium text-foreground">{label}</p>
	<p class="mt-2 font-mono text-sm break-all text-foreground select-all">{rigId}</p>
	<div class="mt-3 flex flex-wrap items-center gap-3">
		<Button variant="outline" size="sm" onclick={copy}>
			{#if copied}
				<CheckIcon size={14} />
				Copied
			{:else}
				<CopyIcon size={14} />
				Copy Rig ID
			{/if}
		</Button>
		<p class="text-sm text-muted-foreground" aria-live="polite">
			{#if copied}
				Rig ID copied.
			{:else if copyFailed}
				Clipboard unavailable. Select the ID and copy it by hand.
			{/if}
		</p>
	</div>
</div>
