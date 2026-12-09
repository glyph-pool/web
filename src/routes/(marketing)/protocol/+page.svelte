<script lang="ts">
import { ArrowRightLinearIcon } from '@solar-icons/svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';

const trace = [
  {
    direction: 'client → pool',
    message: 'hello',
    detail: 'Auth, protocol version, capabilities, optional resume token',
  },
  {
    direction: 'pool → client',
    message: 'welcome',
    detail: 'Session, negotiated capabilities, limits, heartbeat',
  },
  {
    direction: 'pool → client',
    message: 'epoch · job · difficulty',
    detail: 'Current snapshot after every connect or resume',
  },
  {
    direction: 'client → pool',
    message: 'share',
    detail: 'UUIDv7 shareId, jobId, 32-byte nonce solution, search index',
  },
  {
    direction: 'pool → client',
    message: 'verdict · stage=pool',
    detail: 'Native replay result. Provisional.',
  },
  {
    direction: 'pool → client',
    message: 'verdict · stage=provider',
    detail: 'Provider verdict. Authoritative.',
  },
  {
    direction: 'pool → client',
    message: 'credit',
    detail: 'Optional accounting update for accepted work',
  },
];

const registry = [
  { message: 'hello', direction: 'client → pool', cap: '8 KiB' },
  { message: 'welcome', direction: 'pool → client', cap: '8 KiB' },
  { message: 'epoch', direction: 'pool → client', cap: '4 KiB' },
  { message: 'job', direction: 'pool → client', cap: '256 KiB' },
  { message: 'share', direction: 'client → pool', cap: '128 KiB' },
  { message: 'verdict', direction: 'pool → client', cap: '8 KiB' },
  { message: 'credit', direction: 'pool → client', cap: '2 KiB' },
  { message: 'error / close', direction: 'either', cap: '8 KiB / 1 KiB' },
];

const rules = [
  {
    title: 'Transport',
    body: 'WSS only, TLS 1.2 or newer. One binary frame carries exactly one MessagePack envelope; text frames are a protocol violation. The absolute envelope cap is 262,144 bytes.',
  },
  {
    title: 'Encoding',
    body: 'A restricted MessagePack profile: no floats, extension types, duplicate keys, or nil for absent fields. The 34,816-byte network and other binary fields travel as raw MessagePack bin.',
  },
  {
    title: 'Handshake',
    body: 'The first data frame must be hello within 10 seconds. Semver negotiation and capability intersection finish before the pool issues a job.',
  },
  {
    title: 'Failure',
    body: 'Every rejection carries a stable code, a retryable flag, and an optional retryAfterMs. Clients branch on the code, never on the message text.',
  },
];

const work = [
  {
    title: 'Jobs',
    body: 'A job carries a ULID identity, anchor tick and digest, parent network, task descriptor, thresholds, nonce range, and deadline. Task bytes are content-addressed and fetched out of band over HTTPS.',
  },
  {
    title: 'Shares',
    body: 'Every share gets a client-generated UUIDv7 shareId and is deduplicated by that id and by (jobId, solution hash). Reconnects and retries cannot double-count work.',
  },
  {
    title: 'Verdicts',
    body: 'The pool re-scores accepted shares and emits a provisional stage=pool verdict. The provider stage=provider verdict is authoritative for credit; a disagreement keeps both records.',
  },
  {
    title: 'Resume',
    body: 'An opaque, single-use resume token restores acknowledged state and a bounded window of recent verdicts. An unknown or expired token means a fresh hello, not a silent replay.',
  },
];
</script>

<svelte:head>
	<title>GPP/1 protocol: Glyph Pool</title>
	<meta
		name="description"
		content="GPP/1 is the typed wire contract between a Glyph miner rig and the pool: WSS, MessagePack, idempotent shares, two-stage verdicts, and typed errors."
	/>
	<meta property="og:title" content="GPP/1 protocol: Glyph Pool" />
	<meta
		property="og:description"
		content="The typed wire contract between a Glyph miner rig and the pool."
	/>
	<meta property="og:type" content="article" />
</svelte:head>

<div class="wrap py-12 sm:py-16">
	<PageHeader
		title="The GPP/1 wire contract"
		description="The miner and pool exchange MessagePack envelopes over one WSS connection. Version, capability, job, share, verdict, and error semantics are specified in prose, JSON Schema, and byte-exact fixtures."
	>
		<Badge variant="outline">Draft 1.0.0-draft.1</Badge>
	</PageHeader>

	<div class="mt-12 grid gap-10 border-b border-border pb-14 lg:grid-cols-12 lg:gap-8">
		<div class="lg:col-span-7">
			<h2 class="text-2xl font-medium tracking-[-0.03em] text-ink">One session, every transition typed</h2>
			<p class="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
				Credentials travel inside the authenticated hello envelope, never in the URL, query, or
				headers. A reconnect negotiates a fresh session or resumes acknowledged state with a
				single-use token.
			</p>
			<a
				href="/download"
				class="mt-7 inline-flex items-center gap-2 text-sm font-medium text-ink link-quiet"
			>
				Read the miner install contract
				<ArrowRightLinearIcon size={15} />
			</a>
		</div>

		<aside class="lg:col-span-4 lg:col-start-9" aria-label="Endpoint">
			<div class="border-t border-ink pt-4">
				<h2 class="text-[13px] font-medium text-ink">Canonical endpoint</h2>
				<p class="mt-3 break-all font-mono text-[13px] leading-relaxed text-ink-soft">
					wss://api.pool.glyphq.org/gpp/v1
				</p>
			</div>
			<dl class="mt-6 border-t border-border">
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
					<dt class="text-[13px] text-muted-foreground">Hello window</dt>
					<dd class="font-mono text-[13px] text-ink">10 s</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
					<dt class="text-[13px] text-muted-foreground">Heartbeat</dt>
					<dd class="font-mono text-[13px] text-ink">15 s / 45 s</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-3">
					<dt class="text-[13px] text-muted-foreground">Envelope cap</dt>
					<dd class="font-mono text-[13px] text-ink">256 KiB</dd>
				</div>
			</dl>
		</aside>
	</div>

	<section class="border-b border-border py-14" aria-labelledby="trace">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="lg:col-span-4">
				<h2 id="trace" class="text-2xl font-medium tracking-[-0.03em] text-ink">One connection, start to credit</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					The sequence below is the draft contract, not a live session readout. It is the same
					order a miner and the pool follow on every connect.
				</p>
			</div>

			<ol class="lg:col-span-7 lg:col-start-6">
				{#each trace as row, index (row.message)}
					<li class="grid gap-2 border-t border-border py-5 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
						<span class="flex items-center gap-2 text-[12px] text-faint">
							<span
								class="size-1 shrink-0 rounded-full {index < 2 ? 'bg-primary' : 'bg-line-strong'}"
								aria-hidden="true"
							></span>
							{row.direction}
						</span>
						<div class="min-w-0">
							<p class="font-mono text-[13px] text-ink">{row.message}</p>
							<p class="mt-1 text-[13px] leading-relaxed text-muted-foreground">{row.detail}</p>
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="wire-rules">
		<h2 id="wire-rules" class="text-2xl font-medium tracking-[-0.03em] text-ink">Wire rules</h2>
		<div class="mt-8 grid gap-x-10 gap-y-0 md:grid-cols-2">
			{#each rules as rule (rule.title)}
				<article class="border-t border-border py-6 md:odd:pr-10 md:even:border-l md:even:pl-10">
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">{rule.title}</h3>
					<p class="mt-2 max-w-prose text-[15px] leading-relaxed text-muted-foreground">
						{rule.body}
					</p>
				</article>
			{/each}
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="work-rules">
		<h2 id="work-rules" class="text-2xl font-medium tracking-[-0.03em] text-ink">
			Jobs, shares, verdicts
		</h2>
		<div class="mt-8 grid gap-x-10 gap-y-0 md:grid-cols-2">
			{#each work as item (item.title)}
				<article class="border-t border-border py-6 md:odd:pr-10 md:even:border-l md:even:pl-10">
					<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">{item.title}</h3>
					<p class="mt-2 max-w-prose text-[15px] leading-relaxed text-muted-foreground">
						{item.body}
					</p>
				</article>
			{/each}
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="registry">
		<h2 id="registry" class="text-2xl font-medium tracking-[-0.03em] text-ink">Message registry</h2>
		<p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
			Baseline messages with their direction and maximum envelope size. Any message outside this
			registry is a typed error.
		</p>

		<div class="mt-8 overflow-x-auto border-t border-border">
			<table class="w-full min-w-[34rem] border-collapse text-left">
				<caption class="sr-only">
					Baseline GPP/1 messages with direction and maximum envelope size
				</caption>
				<thead>
					<tr class="border-b border-border text-xs text-muted-foreground">
						<th scope="col" class="py-3 pr-4 font-medium">Message</th>
						<th scope="col" class="py-3 pr-4 font-medium">Direction</th>
						<th scope="col" class="py-3 text-right font-medium">Max envelope</th>
					</tr>
				</thead>
				<tbody>
					{#each registry as row (row.message)}
						<tr class="border-b border-border">
							<th scope="row" class="py-3 pr-4 text-left font-mono text-[13px] font-normal text-ink">
								{row.message}
							</th>
							<td class="py-3 pr-4 text-[13px] text-muted-foreground">{row.direction}</td>
							<td class="py-3 text-right font-mono text-[13px] tabular-nums text-ink-soft">{row.cap}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="grid gap-10 py-14 lg:grid-cols-12 lg:gap-8" aria-labelledby="versioning">
		<div class="lg:col-span-7">
			<h2 id="versioning" class="text-2xl font-medium tracking-[-0.03em] text-ink">Compatibility</h2>
			<p class="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
				The envelope major version is the integer v: 1. Within major version 1, new optional
				fields and capabilities are additive: unknown fields are ignored, unknown capabilities
				are dropped, and unknown message types are typed errors. A major mismatch closes with
				4003.
			</p>
			<p class="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
				The spec release is 1.0.0-draft.1. JSON Schema 2020-12 definitions and byte-exact
				conformance fixtures accompany the prose. There is no shared npm package and no runtime
				coupling between implementations.
			</p>
		</div>

		<aside class="lg:col-span-4 lg:col-start-9">
			<h2 class="text-2xl font-medium tracking-[-0.03em] text-ink">Publication status</h2>
			<p class="mt-4 text-[15px] leading-relaxed text-muted-foreground">
				The canonical specification, schema, and fixtures are maintained with the protocol source.
				They are not republished on this site yet, and no example payload here is presented as a
				live fixture.
			</p>
			<p class="mt-5 text-[13px] leading-relaxed text-faint">
				Endpoint reference only. A reachable endpoint does not prove a functional mining session;
				the pool status is the independent check.
			</p>
		</aside>
	</section>

	<div class="flex flex-wrap items-center justify-between gap-6 border-t border-border pt-8">
		<p class="max-w-xl text-[15px] leading-relaxed text-muted-foreground">
			The protocol is open source under Apache-2.0. The web account manages rigs; it never holds a
			wallet key.
		</p>
		<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
			<Button href="/register">Create account</Button>
			<a href="/download" class="link-quiet text-sm font-medium text-ink">Miner download</a>
		</div>
	</div>
</div>
