<script lang="ts">
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { cn } from '$lib/utils.js';

type Failure = {
  status: number;
  code: string;
  message?: string;
  error?: string;
  requestId: string | null;
  retryAfterSeconds: number | null;
};

let {
  failure,
  title = 'Request failed',
  class: className = '',
}: { failure: Failure; title?: string; class?: string } = $props();

const message = $derived(
  failure.message ?? failure.error ?? 'The pool rejected the request. Try again.',
);
</script>

<Alert variant="destructive" class={cn('items-start', className)}>
	<AlertTitle>{title}</AlertTitle>
	<AlertDescription>
		<p>{message}</p>
		<p class="mt-1 text-xs text-muted-foreground">
			{failure.code} · HTTP {failure.status}
			{#if failure.requestId}
				· request {failure.requestId}
			{/if}
			{#if failure.retryAfterSeconds !== null}
				· retry in {failure.retryAfterSeconds}s
			{/if}
		</p>
	</AlertDescription>
</Alert>
