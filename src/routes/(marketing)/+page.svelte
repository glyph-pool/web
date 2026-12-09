<script lang="ts">
import { ArrowRightLinearIcon } from '@solar-icons/svelte';
import { authClient } from '$lib/auth/client';
import HeroScene from '$lib/components/HeroScene.svelte';
import { Button } from '$lib/components/ui/button/index.js';

const session = authClient.useSession();
const signedIn = $derived(Boolean($session.data?.user));

const trace = [
  { message: 'hello', direction: 'client → pool', cap: '8 KiB' },
  { message: 'welcome', direction: 'pool → client', cap: '8 KiB' },
  { message: 'job', direction: 'pool → client', cap: '256 KiB' },
  { message: 'share', direction: 'client → pool', cap: '128 KiB' },
  { message: 'verdict', direction: 'pool → client', cap: '8 KiB' },
  { message: 'credit', direction: 'pool → client', cap: '2 KiB' },
];
</script>

<svelte:head>
	<title>Glyph Pool: a community mining pool for Qubic L1</title>
	<meta
		name="description"
		content="Glyph Pool is a community-run mining pool for Qubic L1. One Rig ID per machine, one typed GPP/1 session, and credit written only from the provider’s verdict."
	/>
	<meta property="og:title" content="Glyph Pool: a community mining pool for Qubic L1" />
	<meta
		property="og:description"
		content="Rig IDs, typed sessions, and provider-final accounting for Qubic miners."
	/>
	<meta property="og:type" content="website" />
	<link rel="canonical" href="https://pool.glyphq.org/" />
</svelte:head>

<section
	class="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-[4.5rem] pb-8 sm:pb-12"
	data-hero
>
	<div class="wrap flex flex-col items-center text-center">
		<h1
			data-hero-headline
			class="display max-w-[13ch] text-[clamp(2.6rem,6.4vw,5.4rem)] text-ink"
		>
			A community pool for Qubic mining
		</h1>

		<p
			data-hero-item
			class="mt-6 max-w-[38rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-[17px]"
		>
			One Rig ID per machine, one typed GPP/1 session, and credit written only from the provider’s
			verdict. The pool re-scores every share before it is submitted.
		</p>

		<div data-hero-item class="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
			{#if signedIn}
				<Button href="/dashboard" size="lg">
					Open dashboard
					<ArrowRightLinearIcon size={16} />
				</Button>
			{:else}
				<Button href="/register" size="lg">
					Create account
					<ArrowRightLinearIcon size={16} />
				</Button>
			{/if}
			<a href="/protocol" class="link-quiet text-sm font-medium text-ink">Read the protocol</a>
		</div>

		<p data-hero-item class="mt-4 text-[13px] text-faint">
			Rig ID only. The miner holds no account password and no wallet key.
		</p>

		<div
			data-hero-scene
			class="relative mt-2 h-[clamp(11rem,20vh,15rem)] w-full max-w-[52rem] sm:mt-4 sm:h-[clamp(12rem,22vh,17rem)]"
		>
			<HeroScene />
		</div>
	</div>
</section>

<section id="pool" class="border-t border-border py-[clamp(5.5rem,10vw,9rem)]">
	<div class="wrap">
		<div class="grid gap-10 lg:grid-cols-12 lg:gap-8">
			<h2
				data-reveal
				class="display max-w-[15ch] text-[clamp(2.4rem,4.8vw,4.4rem)] text-ink lg:col-span-7"
			>
				A pool is a set of accounting rules.
			</h2>
			<div
				class="max-w-[34rem] space-y-5 text-[15px] leading-relaxed text-muted-foreground lg:col-span-4 lg:col-start-9 lg:self-end sm:text-base"
			>
				<p>
					Glyph Pool turns useful proof of work on Qubic into one typed session per rig. The
					provider supplies the epoch and the parent network; the rig searches for a better child
					and submits its candidate as a share.
				</p>
				<p>
					The pool replays that candidate with the native bpp9000 scorer, then records the
					provider’s final verdict. It never substitutes its own accounting for the result.
				</p>
			</div>
		</div>

		<dl class="mt-16 border-t border-border">
			<div class="grid gap-2 border-b border-border py-6 md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-8">
				<dt class="text-[13px] font-medium text-ink">Mining target</dt>
				<dd class="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
					The useful proof of work trains an artificial neural network. A better candidate is the
					work.
				</dd>
				<dd class="text-[13px] text-faint">Qubic L1</dd>
			</div>
			<div class="grid gap-2 border-b border-border py-6 md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-8">
				<dt class="text-[13px] font-medium text-ink">Accounting</dt>
				<dd class="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
					The pool re-scores every accepted share and keeps both results when it disagrees with
					the provider.
				</dd>
				<dd class="text-[13px] text-faint">Provider-final</dd>
			</div>
			<div class="grid gap-2 border-b border-border py-6 md:grid-cols-[12rem_1fr_auto] md:items-baseline md:gap-8">
				<dt class="text-[13px] font-medium text-ink">Custody</dt>
				<dd class="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
					The web account manages rigs and reads the ledger. It does not hold a wallet key or sign
					transactions.
				</dd>
				<dd class="text-[13px] text-faint">None</dd>
			</div>
		</dl>
	</div>
</section>

<section id="rig" class="border-t border-border py-[clamp(5.5rem,10vw,9rem)]">
	<div class="wrap grid gap-12 lg:grid-cols-12 lg:gap-8">
		<div class="lg:col-span-4">
			<h2 class="display max-w-[12ch] text-[clamp(2.2rem,3.8vw,3.6rem)] text-ink">
				A rig holds one credential.
			</h2>
			<p class="mt-5 max-w-[28rem] text-[15px] leading-relaxed text-muted-foreground">
				No miner login, password, or account session. The miner connects with a Rig ID and nothing
				else.
			</p>
		</div>

		<ol class="lg:col-span-7 lg:col-start-6">
			<li class="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-border py-7 sm:grid-cols-[4rem_1fr] sm:gap-6">
				<span class="font-serif text-xl leading-none text-faint">01</span>
				<div>
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Create a Rig ID</h3>
					<p class="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
						The dashboard issues one credential per machine and shows it once. Store it before
						you close the panel.
					</p>
				</div>
			</li>
			<li class="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-border py-7 sm:grid-cols-[4rem_1fr] sm:gap-6">
				<span class="font-serif text-xl leading-none text-faint">02</span>
				<div>
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Connect the miner</h3>
					<p class="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
						The miner opens one GPP/1 session over WSS and sends the Rig ID inside the
						authenticated hello envelope.
					</p>
				</div>
			</li>
			<li class="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-border py-7 sm:grid-cols-[4rem_1fr] sm:gap-6">
				<span class="font-serif text-xl leading-none text-faint">03</span>
				<div>
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Submit a candidate</h3>
					<p class="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
						The rig searches for a better child network and sends each candidate as a share with
						its own UUIDv7 id.
					</p>
				</div>
			</li>
			<li class="grid grid-cols-[2.5rem_1fr] gap-4 border-y border-border py-7 sm:grid-cols-[4rem_1fr] sm:gap-6">
				<span class="font-serif text-xl leading-none text-faint">04</span>
				<div>
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Settle the share</h3>
					<p class="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
						The pool re-scores it first. The provider’s verdict decides whether it counts and how
						it is weighted.
					</p>
				</div>
			</li>
		</ol>
	</div>
</section>

<section id="accounting" class="border-t border-border py-[clamp(5.5rem,10vw,9rem)]">
	<div class="wrap">
		<div class="max-w-[46rem]">
			<h2 class="max-w-[18ch] font-serif text-[clamp(2.5rem,4.4vw,4.2rem)] leading-[1.02] tracking-[-0.02em] text-ink">
				Solo pays one identity. PPLNS pays the window.
			</h2>
			<p class="mt-5 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
				Every account starts on PPLNS. Solo is available only when an operator binds a provider
				identity to an account, and the mode is snapshotted when a share is credited.
			</p>
		</div>

		<div class="mt-14 grid border-t border-border md:grid-cols-2">
			<article class="border-b border-border py-9 md:border-r md:border-b-0 md:pr-12">
				<h3 class="text-2xl font-medium tracking-[-0.025em] text-ink">Solo</h3>
				<p class="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
					Revenue stays with one provider identity. It is paid to the account that identity is
					explicitly bound to, and only after that binding is set to solo.
				</p>
				<p class="mt-6 text-[13px] leading-relaxed text-faint">
					An unbound identity has no solo owner. Its revenue joins the PPLNS pool instead.
				</p>
			</article>
			<article class="py-9 md:pl-12">
				<h3 class="text-2xl font-medium tracking-[-0.025em] text-ink">PPLNS</h3>
				<p class="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
					Revenue is pooled across confirmed work for the epoch and split by frozen weights.
					Lower error and a higher shift both increase a share’s weight.
				</p>
				<p class="mt-6 rounded-md border border-border bg-card px-4 py-3 font-mono text-[12px] leading-relaxed text-ink-soft">
					weight = max(8760 - providerScore, 1) × (shift + 1)
				</p>
			</article>
		</div>

		<p class="mt-10 max-w-3xl text-[13px] leading-relaxed text-faint">
			Changing the mode later does not rewrite history. Each share credit keeps the mode it was
			given, and an epoch’s fee is frozen before distribution.
		</p>
	</div>
</section>

<section
	id="protocol"
	class="flex min-h-[calc(100svh-4.5rem)] items-center bg-ink py-[clamp(5.5rem,10vw,9rem)] text-paper"
>
	<div class="wrap grid w-full gap-12 lg:grid-cols-12 lg:gap-8">
		<div class="lg:col-span-5">
			<h2 class="display max-w-[13ch] text-[clamp(2.2rem,3.8vw,3.6rem)] text-paper">
				The provider decides. The pool writes both.
			</h2>
			<p class="mt-5 max-w-[30rem] text-[15px] leading-relaxed text-paper/65">
				GPP/1 is a typed contract: MessagePack envelopes over one WSS connection, idempotent
				shares, two-stage verdicts, and errors with stable codes. A re-score is a deterministic
				check, not a second ledger.
			</p>
			<a
				href="/protocol"
				class="mt-8 inline-flex items-center gap-2 border-b border-paper/25 pb-1 text-sm font-medium text-paper transition-colors hover:border-paper"
			>
				Read the protocol
				<ArrowRightLinearIcon size={15} />
			</a>
		</div>

		<div class="lg:col-span-6 lg:col-start-7">
			<div data-reveal class="border-t border-paper/15">
				<div class="grid grid-cols-[1fr_auto] gap-4 border-b border-paper/15 py-3 text-[11px] text-paper/45">
					<span>Message</span>
					<span class="text-right">Max envelope</span>
				</div>
				{#each trace as row (row.message)}
					<div
						class="grid grid-cols-[1fr_auto] items-baseline gap-4 border-b border-paper/15 py-4 sm:grid-cols-[9rem_1fr_auto]"
					>
						<span class="font-mono text-[13px] text-paper">{row.message}</span>
						<span class="hidden text-[13px] text-paper/50 sm:block">{row.direction}</span>
						<span class="text-right font-mono text-[13px] text-paper/50">{row.cap}</span>
					</div>
				{/each}
			</div>
			<p class="mt-5 text-[12px] leading-relaxed text-paper/40">
				Baseline messages from the draft specification. Sizes are envelope caps, not live
				readings.
			</p>
		</div>
	</div>
</section>

<section id="start" class="border-t border-border py-[clamp(5.5rem,10vw,9rem)]">
	<div class="wrap grid gap-12 lg:grid-cols-12 lg:gap-8">
		<div class="lg:col-span-7">
			<h2 class="display max-w-[12ch] text-[clamp(2.4rem,5vw,4.4rem)] text-ink">
				Start with one account.
			</h2>
			<p class="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-muted-foreground sm:text-base">
				The account owns rigs and reads the ledger. Mining opens when the first verified miner
				build is published; this page will link to it then.
			</p>
		</div>

		<div data-reveal class="lg:col-span-4 lg:col-start-9 lg:self-end">
			<div class="border-t border-border pt-6">
				<p class="text-[13px] font-medium text-ink">Miner builds</p>
				<p class="mt-2 text-2xl font-medium tracking-[-0.025em] text-ink">Not published yet</p>
				<p class="mt-3 text-[13px] leading-relaxed text-muted-foreground">
					Version 0.1.0 targets Linux x64, Linux arm64, and macOS arm64. The download page holds
					the installer contract.
				</p>
				<div class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
					{#if signedIn}
						<Button href="/dashboard">Open dashboard</Button>
					{:else}
						<Button href="/register">Create account</Button>
					{/if}
					<a href="/download" class="link-quiet text-sm font-medium text-ink">Check build status</a>
				</div>
			</div>
		</div>
	</div>
</section>
