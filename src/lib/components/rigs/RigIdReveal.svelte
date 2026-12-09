<script lang="ts">
import { CheckLinearIcon as CheckIcon, CopyLinearIcon as CopyIcon } from '@solar-icons/svelte';
import { cn } from '$lib/utils.js';

let {
  rigId,
  label = 'Rig ID',
  class: className = '',
}: { rigId: string; label?: string; class?: string } = $props();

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

<div class={cn('rounded-lg border border-border bg-card p-5 sm:p-6', className)}>
	<p class="text-[13px] font-medium text-muted-foreground">{label}</p>
	<p class="mt-4 break-all font-mono text-sm tracking-[0.04em] text-ink tabular-nums">
		{rigId}
	</p>
	<p class="mt-3 text-[12px] leading-relaxed text-muted-foreground">
		Shown once. Copy it into the miner configuration now. The pool cannot reveal it again; rotate
		the rig to issue a new ID.
	</p>
	<div class="mt-4 flex flex-wrap items-center gap-3">
		<button
			type="button"
			onclick={copy}
			class="inline-flex min-h-10 items-center gap-2 rounded-md border border-line-strong px-3 text-[13px] font-medium text-ink transition-colors hover:border-ink hover:bg-secondary/50"
		>
			{#if copied}
				<CheckIcon size={14} />
				Copied
			{:else}
				<CopyIcon size={14} />
				Copy Rig ID
			{/if}
		</button>
		{#if copyFailed}
			<p role="alert" class="text-[12px] text-muted-foreground">
				Clipboard unavailable. Select the ID and copy it manually.
			</p>
		{/if}
	</div>
</div>
