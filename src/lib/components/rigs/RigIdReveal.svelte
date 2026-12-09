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

<div class={cn('pixel-frame bg-ink-900/40 p-5 sm:p-6', className)}>
	<p class="eyebrow">{label}</p>
	<p class="mt-4 break-all font-mono text-sm tracking-[0.04em] text-bone-50 tabular-nums">
		{rigId}
	</p>
	<p class="mt-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
		Shown once. Copy it into the miner configuration now. The pool cannot reveal it again; rotate
		the rig to issue a new ID.
	</p>
	<div class="mt-4 flex flex-wrap items-center gap-3">
		<button
			type="button"
			onclick={copy}
			class="inline-flex min-h-10 items-center gap-2 border border-line-strong px-3 font-mono text-[10px] tracking-[0.16em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50"
		>
			{#if copied}
				<CheckIcon size={14} />
				copied
			{:else}
				<CopyIcon size={14} />
				copy rig id
			{/if}
		</button>
		{#if copyFailed}
			<p role="alert" class="font-mono text-[10px] text-bone-500">
				Clipboard unavailable. Select the ID and copy it manually.
			</p>
		{/if}
	</div>
</div>
