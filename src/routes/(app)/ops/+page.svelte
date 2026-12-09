<script lang="ts">
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import AdminOverview from '$lib/features/ops/AdminOverview.svelte';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Operations — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Operations"
	title="Operations"
	description="Admin-only pool totals and system presence, read from the pool API at request time. No trends, estimates, or secret values are rendered."
>
	<Badge variant="outline">admin only</Badge>
	{#if data.overview.system.environment}
		<Badge variant="secondary">{data.overview.system.environment}</Badge>
	{/if}
</PageHeader>

<AdminOverview overview={data.overview} fetchedAt={data.fetchedAt} />
