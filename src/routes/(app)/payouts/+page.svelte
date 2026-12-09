<script lang="ts">
import EmptyState from '$lib/components/EmptyState.svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
</script>

<svelte:head>
	<title>Payouts — Glyph Pool</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageHeader
	eyebrow="Payouts"
	title="Payouts"
	description="Provider-backed credit and epoch settlement. The web is read-only: it never signs, submits, or stores a wallet key."
/>

<div class="mt-8">
	<EmptyState
		label="Payout history"
		title="No payouts reported"
		description="The pool ledger API does not expose payable balances or payout receipts yet. Nothing on this page is estimated. Once available, epoch credit, pending balance, and settled transaction IDs will appear here."
	/>
</div>
