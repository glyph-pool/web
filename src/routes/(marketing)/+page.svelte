<script lang="ts">
import { authClient } from '$lib/auth/client';
import { Button } from '$lib/components/ui/button/index.js';
import HeroConsole from '$lib/features/landing/HeroConsole.svelte';
import RigPath from '$lib/features/landing/RigPath.svelte';
import Workflow from '$lib/features/landing/Workflow.svelte';

const session = authClient.useSession();
const signedIn = $derived(Boolean($session.data?.user));
</script>

<svelte:head>
	<title>Glyph Pool — community mining pool for Qubic L1</title>
	<meta
		name="description"
		content="Glyph Pool is a community-run mining pool for Qubic L1. One Rig ID per machine, one typed GPP/1 session, native share re-scoring, and credit from the provider's verdict."
	/>
	<link rel="canonical" href="https://pool.glyphq.org/" />
</svelte:head>

<section class="pixel-grid border-b border-line">
	<div
		class="mx-auto grid w-full max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-24"
	>
		<div class="min-w-0">
			<div class="flex items-center gap-3">
				<span class="flex gap-1" aria-hidden="true">
					<span class="size-1.5 bg-bone-50"></span>
					<span class="size-1.5 bg-bone-500"></span>
					<span class="size-1.5 bg-line-strong"></span>
				</span>
				<p class="eyebrow">Community pool · Qubic L1</p>
			</div>

			<h1
				class="mt-8 max-w-3xl font-display text-[2.6rem] leading-[1.04] tracking-[-0.035em] text-bone-50 sm:text-6xl lg:text-[4.25rem]"
			>
				Qubic mining, with the wiring visible.
			</h1>

			<p class="mt-7 max-w-xl text-base leading-relaxed text-bone-300 sm:text-lg">
				Glyph Pool is a community-run mining pool for Qubic L1. Each machine connects with one
				Rig ID over a typed GPP/1 session. Accepted shares are re-scored by the pool, but credit is
				written only from the mining provider's verdict.
			</p>

			<div class="mt-10 flex flex-wrap items-center gap-3">
				{#if signedIn}
					<Button href="/dashboard">Open dashboard</Button>
				{:else}
					<Button href="/register">Create account</Button>
				{/if}
				<Button href="/protocol" variant="outline">Read the protocol</Button>
				<a
					href="/download"
					class="eyebrow inline-flex min-h-11 items-center transition-colors hover:text-bone-100"
				>
					miner distribution →
				</a>
			</div>

			<ul class="mt-12 grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
				<li>
					<p class="eyebrow">credential</p>
					<p class="mt-2 font-mono text-[11px] tracking-[0.06em] text-bone-100">Rig ID only</p>
					<p class="mt-1 text-xs leading-relaxed text-bone-500">No miner login or password.</p>
				</li>
				<li>
					<p class="eyebrow">accounting</p>
					<p class="mt-2 font-mono text-[11px] tracking-[0.06em] text-bone-100">
						provider verdict
					</p>
					<p class="mt-1 text-xs leading-relaxed text-bone-500">
						The pool re-scores; the provider settles.
					</p>
				</li>
				<li>
					<p class="eyebrow">metrics</p>
					<p class="mt-2 font-mono text-[11px] tracking-[0.06em] text-bone-100">
						reported or absent
					</p>
					<p class="mt-1 text-xs leading-relaxed text-bone-500">
						Unreported data is never shown as zero.
					</p>
				</li>
			</ul>
		</div>

		<HeroConsole />
	</div>
</section>

<section class="border-b border-line">
	<div class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
		<div class="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
			<div>
				<div class="flex items-center gap-3">
					<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
					<p class="eyebrow">Useful mining</p>
				</div>
				<h2
					class="mt-6 max-w-md font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50"
				>
					The work is a neural network. The pool is the route.
				</h2>
			</div>
			<div class="max-w-2xl space-y-4 text-sm leading-relaxed text-bone-300 sm:text-base">
				<p>
					Qubic's useful proof of work trains an artificial neural network. The provider
					supplies the epoch and the parent ANN; a rig searches for a better child network and
					submits its candidate as a share.
				</p>
				<p>
					Glyph Pool turns that exchange into one typed session per rig. It replays every
					candidate with the native scorer, then records the provider's final verdict. The pool
					never talks to a Qubic node and never substitutes its own accounting.
				</p>
			</div>
		</div>

		<div class="mt-10">
			<Workflow />
		</div>

		<p class="mt-4 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
			Re-scoring is a deterministic check, not a second ledger. A provisional pool verdict does
			not write credit.
		</p>
	</div>
</section>

<section class="border-b border-line">
	<div class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
		<div class="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
			<div>
				<div class="flex items-center gap-3">
					<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
					<p class="eyebrow">Why a community pool</p>
				</div>
				<h2
					class="mt-6 max-w-md font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50"
				>
					A pool should show its rules, not just its totals.
				</h2>
				<div class="mt-6 max-w-xl space-y-4 text-sm leading-relaxed text-bone-300 sm:text-base">
					<p>
						Community-run means the operating surface is inspectable. The wire contract is
						maintained as a specification with schemas and conformance fixtures, the browser
						never holds a wallet key, and every unreported value stays unavailable instead of
						becoming a zero.
					</p>
					<p>
						The web does not custody funds or sign transactions. Fee and payout terms are not
						published yet, so this page does not show a placeholder percentage. They publish
						before mining opens.
					</p>
				</div>
			</div>

			<aside class="pixel-frame h-fit bg-ink-950" aria-label="Settlement contract">
				<div class="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
					<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
						settlement contract
					</p>
					<span class="flex gap-1" aria-hidden="true">
						<span class="size-1.5 bg-bone-300"></span>
						<span class="size-1.5 bg-line-strong"></span>
						<span class="size-1.5 bg-line-strong"></span>
					</span>
				</div>

				<dl class="divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">re-score</dt>
						<dd class="text-bone-100">native bpp9000 replay</dd>
					</div>
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">credit</dt>
						<dd class="text-bone-100">provider verdict only</dd>
					</div>
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">disagreement</dt>
						<dd class="text-bone-100">both sides recorded</dd>
					</div>
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">fee</dt>
						<dd class="text-bone-500">not published yet</dd>
					</div>
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">payout scheme</dt>
						<dd class="text-bone-500">not published yet</dd>
					</div>
					<div class="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
						<dt class="text-bone-500 uppercase">web custody</dt>
						<dd class="text-bone-100">none</dd>
					</div>
				</dl>

				<p
					class="border-t border-line px-4 py-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500"
				>
					Payout records will come from the pool ledger when that API is exposed. Nothing here
					is an estimate.
				</p>
			</aside>
		</div>
	</div>
</section>

<section class="border-b border-line">
	<div class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
		<div class="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
			<div>
				<div class="flex items-center gap-3">
					<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
					<p class="eyebrow">Rig setup</p>
				</div>
				<h2
					class="mt-6 max-w-md font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50"
				>
					One Rig ID. No miner account.
				</h2>
			</div>
			<p class="max-w-xl self-end text-sm leading-relaxed text-bone-300 sm:text-base">
				The web account manages rigs and reads the ledger. The miner holds one credential and
				nothing else.
			</p>
		</div>

		<div class="mt-10">
			<RigPath />
		</div>
	</div>
</section>

<section>
	<div class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
		<div class="pixel-frame bg-ink-900/40 p-6 sm:p-8">
			<div class="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
				<div>
					<div class="flex items-center gap-3">
						<span class="flex gap-1" aria-hidden="true">
							<span class="size-1.5 bg-bone-300"></span>
							<span class="size-1.5 bg-line-strong"></span>
							<span class="size-1.5 bg-line-strong"></span>
						</span>
						<p class="eyebrow">Start</p>
					</div>
					<h2
						class="mt-4 font-display text-2xl leading-tight tracking-[-0.03em] text-bone-50 sm:text-3xl"
					>
						Start with one account, one rig.
					</h2>
					<p class="mt-3 max-w-2xl text-sm leading-relaxed text-bone-300">
						Create the account that owns the rig. The dashboard reports the pool's real state —
						or says plainly that it is unavailable.
					</p>
				</div>

				<div class="flex flex-wrap gap-3">
					{#if signedIn}
						<Button href="/dashboard">Open dashboard</Button>
					{:else}
						<Button href="/register">Create account</Button>
					{/if}
					<Button href="/download" variant="outline">Miner distribution</Button>
				</div>
			</div>

			<ul
				class="mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 font-mono text-[10px] tracking-[0.08em] text-bone-500"
			>
				<li>miner builds: not published</li>
				<li>payout ledger: not exposed</li>
				<li>hashrate: not reported</li>
			</ul>
		</div>
	</div>
</section>
