<script lang="ts">
import { page } from '$app/state';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';

type OpsErrorCopy = {
  title: string;
  description: string;
  retry: boolean;
};

const copy: OpsErrorCopy = $derived.by(() => {
  if (page.status === 403) {
    return {
      title: 'Admin access required',
      description:
        'The pool refused this account admin access. No totals, user records, or configuration values were returned.',
      retry: false,
    };
  }
  if (page.status === 404) {
    return {
      title: 'Overview not exposed',
      description:
        'The pool API does not return an admin overview. The page stays empty rather than showing invented operational data.',
      retry: false,
    };
  }
  if (page.status === 429) {
    return {
      title: 'Overview rate limited',
      description:
        'The pool asked this client to retry the admin overview later. Existing values are not reused as current.',
      retry: true,
    };
  }
  if (page.status === 401) {
    return {
      title: 'Session expired',
      description: 'The pool rejected this session. Sign in again to request the overview.',
      retry: false,
    };
  }
  return {
    title: 'Overview unavailable',
    description:
      'The pool admin overview could not be read. Counts and configuration are not shown rather than guessed or cached.',
    retry: true,
  };
});
</script>

<svelte:head>
	<title>Operations · Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader title="Operations" description="Admin pool state and configuration.">
	<Badge variant="outline">HTTP {page.status}</Badge>
</PageHeader>

<section class="mt-8 rounded-lg border border-border bg-card p-6">
	<h2 class="text-lg font-medium text-foreground">{copy.title}</h2>
	<p class="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{copy.description}</p>
	<div class="mt-5 flex flex-wrap gap-2">
		<Button href="/dashboard" variant="outline">Return to dashboard</Button>
		{#if copy.retry}
			<Button href="/ops" variant="outline">Retry overview</Button>
		{/if}
	</div>
</section>
