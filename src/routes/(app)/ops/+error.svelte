<script lang="ts">
import { page } from '$app/state';
import EmptyState from '$lib/components/EmptyState.svelte';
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
        'The pool API refused this account admin access (HTTP 403). No pool totals, user records, or configuration flags were returned to this page.',
      retry: false,
    };
  }
  if (page.status === 404) {
    return {
      title: 'Overview not exposed',
      description:
        'The pool API does not return an admin overview (HTTP 404). The page stays empty rather than showing invented operational data.',
      retry: false,
    };
  }
  if (page.status === 429) {
    return {
      title: 'Overview rate limited',
      description:
        'The pool API asked this client to retry the admin overview later (HTTP 429). Existing values are not reused as if they were current.',
      retry: true,
    };
  }
  if (page.status === 401) {
    return {
      title: 'Session expired',
      description:
        'The pool API rejected this session (HTTP 401). Sign in again to request the admin overview.',
      retry: false,
    };
  }
  return {
    title: 'Overview unavailable',
    description: `The pool admin overview could not be read (HTTP ${page.status}). Counts and configuration are not shown rather than guessed, cached, or fabricated.`,
    retry: true,
  };
});
</script>

<svelte:head>
	<title>Operations — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Operations"
	title="Operations"
	description="Admin-only pool state and configuration. Counts appear only when the pool API returns them."
>
	<Badge variant="outline">HTTP {page.status}</Badge>
</PageHeader>

<div class="mt-8">
	<EmptyState
		label={`HTTP ${page.status}`}
		title={copy.title}
		description={copy.description}
	>
		<Button href="/dashboard" variant="outline">Return to dashboard</Button>
		{#if copy.retry}
			<Button href="/ops" variant="ghost">Retry overview</Button>
		{/if}
	</EmptyState>
</div>
