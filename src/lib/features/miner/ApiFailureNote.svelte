<script lang="ts">
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { cn } from '$lib/utils.js';
import type { ApiFailure, RigActionFailure } from './types';

type Failure = ApiFailure | RigActionFailure;

let {
  failure,
  title = 'Pool request failed',
  class: className = '',
}: { failure: Failure; title?: string; class?: string } = $props();

const message = $derived('message' in failure ? failure.message : failure.error);
</script>

<Alert variant="destructive" class={cn('items-start', className)}>
	<AlertTitle>{title}</AlertTitle>
	<AlertDescription>
		<p>{message}</p>
		<p class="mt-2 font-mono text-[10px] tracking-[0.06em] text-bone-500 break-all">
			{failure.code} · HTTP {failure.status}
			{#if failure.requestId}
				· request {failure.requestId}
			{/if}
		</p>
	</AlertDescription>
</Alert>
