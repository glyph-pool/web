<script lang="ts">
import type { Rig } from './types.js';

let {
  rig,
  onRename,
  onRotate,
  onRevoke,
}: {
  rig: Rig;
  onRename: (rig: Rig) => void;
  onRotate: (rig: Rig) => void;
  onRevoke: (rig: Rig) => void;
} = $props();

const actionClass =
  'text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring';
</script>

<div class="flex items-center justify-end gap-4 whitespace-nowrap">
	{#if rig.revokedAt === null}
		<button type="button" class={actionClass} onclick={() => onRename(rig)}>Rename</button>
		<button type="button" class={actionClass} onclick={() => onRotate(rig)}>Rotate</button>
		<button
			type="button"
			class="text-sm text-destructive underline-offset-4 hover:underline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-ring"
			onclick={() => onRevoke(rig)}
		>
			Revoke
		</button>
	{:else}
		<span class="text-sm text-muted-foreground">Revoked</span>
	{/if}
</div>
