<script lang="ts">
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { cn } from '$lib/utils.js';
import type { FormFailure } from './types.js';

type Result = { ok: true; message: string } | FormFailure;

let {
  result,
  successTitle = 'Saved',
  failureTitle = 'Request failed',
  class: className = '',
}: {
  result: Result | null;
  successTitle?: string;
  failureTitle?: string;
  class?: string;
} = $props();
</script>

{#if result}
	<Alert variant={result.ok ? 'default' : 'destructive'} class={cn('items-start', className)}>
		<AlertTitle>{result.ok ? successTitle : failureTitle}</AlertTitle>
		<AlertDescription>
			<p>{result.ok ? result.message : result.error}</p>
			{#if !result.ok}
				<p class="mt-1 text-xs text-muted-foreground">
					{result.code} · HTTP {result.status}
					{#if result.requestId}
						· request {result.requestId}
					{/if}
					{#if result.retryAfterSeconds !== null}
						· retry in {result.retryAfterSeconds}s
					{/if}
				</p>
			{/if}
		</AlertDescription>
	</Alert>
{/if}
