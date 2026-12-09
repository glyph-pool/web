<script lang="ts">
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';

const trace = [
  {
    direction: 'client → pool',
    message: 'hello',
    detail: 'auth · protocol version · capabilities · optional resume token',
  },
  {
    direction: 'pool → client',
    message: 'welcome',
    detail: 'session · negotiated caps · limits · heartbeat',
  },
  {
    direction: 'pool → client',
    message: 'epoch · job · difficulty',
    detail: 'current snapshot after every connect or resume',
  },
  {
    direction: 'client → pool',
    message: 'share',
    detail: 'UUIDv7 shareId · jobId · nonce · candidate solution',
  },
  {
    direction: 'pool → client',
    message: 'verdict · stage=pool',
    detail: 'native replay result · provisional',
  },
  {
    direction: 'pool → client',
    message: 'verdict · stage=provider',
    detail: 'authoritative verdict · final',
  },
  {
    direction: 'pool → client',
    message: 'credit',
    detail: 'optional accounting update for accepted work',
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
</script>

<svelte:head>
	<title>Protocol — Glyph Pool</title>
	<meta
		name="description"
		content="GPP/1 is the typed wire contract between a Glyph miner rig and the pool: WSS, MessagePack, idempotent shares, two-stage verdicts, and typed errors."
	/>
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
	<PageHeader
		eyebrow="GPP/1 · 1.0.0-draft.1"
		title="One persistent session. Every transition typed."
		description="The miner and pool exchange MessagePack envelopes over a single WSS connection. Version, capability, job, share, verdict, and error semantics are specified in prose, JSON Schema, and byte-exact fixtures."
	>
		<Badge variant="outline">draft</Badge>
	</PageHeader>

	<div class="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
		<figure class="pixel-frame bg-ink-950">
			<figcaption
				class="flex items-center justify-between gap-4 border-b border-line px-4 py-3 text-left"
			>
				<span class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
					session trace / one connection
				</span>
				<span class="flex gap-1" aria-hidden="true">
					<span class="size-1.5 bg-bone-50"></span>
					<span class="size-1.5 bg-bone-300"></span>
					<span class="size-1.5 bg-line-strong"></span>
				</span>
			</figcaption>

			<ol class="divide-y divide-line font-mono text-[11px] tracking-[0.04em]">
				{#each trace as row, index (row.message)}
					<li class="grid gap-2 px-4 py-3 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
						<span class="flex items-center gap-2 text-bone-500">
							<span
								class="size-1 shrink-0 {index < 2 ? 'bg-bone-50' : 'bg-line-strong'}"
								aria-hidden="true"
							></span>
							{row.direction}
						</span>
						<div class="min-w-0">
							<p class="text-bone-100">{row.message}</p>
							<p class="mt-1 text-[10px] leading-relaxed tracking-[0.04em] text-bone-500">
								{row.detail}
							</p>
						</div>
					</li>
				{/each}
			</ol>

			<p
				class="border-t border-line px-4 py-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500"
			>
				Sequence from the draft specification. This is a contract diagram, not a live session
				readout.
			</p>
		</figure>

		<aside class="pixel-frame h-fit bg-ink-900/40" aria-label="Canonical endpoint">
			<div class="border-b border-line px-4 py-3">
				<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
					canonical endpoint
				</p>
			</div>
			<div class="px-4 py-5">
				<p class="break-all font-mono text-[11px] leading-relaxed text-bone-100">
					wss://api.pool.glyphq.org/gpp/v1
				</p>
				<p class="mt-4 text-sm leading-relaxed text-bone-300">
					TLS is mandatory outside loopback. Credentials travel inside the authenticated
					<code class="font-mono text-bone-100">hello</code> envelope, never in the URL, query, or
					headers.
				</p>
			</div>
			<dl class="divide-y divide-line border-t border-line font-mono text-[11px] tracking-[0.06em]">
				<div class="flex items-baseline justify-between gap-6 px-4 py-3">
					<dt class="text-bone-500 uppercase">hello window</dt>
					<dd class="text-bone-100">10 s</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 px-4 py-3">
					<dt class="text-bone-500 uppercase">heartbeat</dt>
					<dd class="text-bone-100">15 s / 45 s</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 px-4 py-3">
					<dt class="text-bone-500 uppercase">envelope cap</dt>
					<dd class="text-bone-100">256 KiB</dd>
				</div>
			</dl>
		</aside>
	</div>

	<section class="mt-12" aria-labelledby="wire-rules">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="wire-rules" class="eyebrow">Wire rules</h2>
		</div>

		<div class="mt-4 grid gap-px border border-line bg-line md:grid-cols-2">
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Transport</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					WSS only, TLS 1.2 or newer. One binary frame carries exactly one MessagePack
					envelope; text frames are a protocol violation. The absolute envelope cap is 262,144
					bytes.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Encoding</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					A restricted MessagePack profile: no floats, extension types, duplicate keys, or nil
					for absent fields. The 34,816-byte ANN and other binary fields travel as raw
					MessagePack <span class="font-mono text-bone-100">bin</span>.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Handshake</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					The first data frame must be <span class="font-mono text-bone-100">hello</span> within
					10 seconds. Semver negotiation and capability intersection finish before the pool
					issues a job.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Failure</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					Every rejection carries a stable code, a retryable flag, and an optional
					<span class="font-mono text-bone-100">retryAfterMs</span>. Clients branch on the code,
					never on the message text.
				</p>
			</article>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="work-rules">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="work-rules" class="eyebrow">Jobs, shares, verdicts</h2>
		</div>

		<div class="mt-4 grid gap-px border border-line bg-line md:grid-cols-2">
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Jobs</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					A job carries a ULID identity, anchor tick and digest, parent ANN, task descriptor,
					thresholds, nonce range, and deadline. Task bytes are content-addressed and fetched
					out of band over HTTPS; they are never inlined into a frame.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Shares</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					Every share gets a client-generated UUIDv7 <span class="font-mono text-bone-100"
						>shareId</span
					>
					and is deduplicated by that ID and by <span class="font-mono text-bone-100"
						>(jobId, nonce)</span
					>. Reconnects and retries cannot double-count work.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Verdicts</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					The pool re-scores accepted shares and emits a provisional
					<span class="font-mono text-bone-100">stage=pool</span> verdict. The provider's
					<span class="font-mono text-bone-100">stage=provider</span> verdict is authoritative
					for credit; a disagreement keeps both records.
				</p>
			</article>
			<article class="bg-ink-950 p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Resume</h3>
				<p class="mt-3 text-sm leading-relaxed text-bone-300">
					An opaque, single-use resume token restores acknowledged state and a bounded window
					of recent verdicts. An unknown or expired token means a fresh
					<span class="font-mono text-bone-100">hello</span>, not a silent replay.
				</p>
			</article>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="message-registry">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="message-registry" class="eyebrow">Message registry</h2>
		</div>

		<div class="mt-4 overflow-x-auto border border-line">
			<table class="w-full min-w-[34rem] border-collapse font-mono text-[11px] tracking-[0.04em]">
				<caption class="sr-only">
					Baseline GPP/1 messages with direction and maximum envelope size
				</caption>
				<thead>
					<tr class="border-b border-line-strong text-left text-bone-500 uppercase">
						<th scope="col" class="px-4 py-3 font-normal">message</th>
						<th scope="col" class="px-4 py-3 font-normal">direction</th>
						<th scope="col" class="px-4 py-3 text-right font-normal">max envelope</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-line">
					{#each registry as row (row.message)}
						<tr class="text-bone-300">
							<th scope="row" class="px-4 py-3 text-left font-normal text-bone-100">
								{row.message}
							</th>
							<td class="px-4 py-3">{row.direction}</td>
							<td class="px-4 py-3 text-right tabular-nums">{row.cap}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="mt-12 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]" aria-labelledby="versioning">
		<div class="border border-line bg-ink-950 p-5 sm:p-6">
			<h2 id="versioning" class="font-display text-xl tracking-[-0.02em] text-bone-50">
				Compatibility
			</h2>
			<p class="mt-3 text-sm leading-relaxed text-bone-300">
				The envelope major version is the integer <span class="font-mono text-bone-100">v: 1</span>.
				Within major version 1, new optional fields and capabilities are additive: unknown fields
				are ignored, unknown capabilities are dropped, and unknown message types are typed
				errors. A major mismatch closes with <span class="font-mono text-bone-100">4003</span>.
			</p>
			<p class="mt-4 text-sm leading-relaxed text-bone-300">
				The spec release is <span class="font-mono text-bone-100">1.0.0-draft.1</span>. JSON
				Schema 2020-12 definitions and byte-exact conformance fixtures accompany the prose.
				There is no shared npm package and no runtime coupling between implementations.
			</p>
		</div>

		<div class="border border-line bg-ink-900/40 p-5 sm:p-6">
			<h2 class="font-display text-xl tracking-[-0.02em] text-bone-50">Publication status</h2>
			<p class="mt-3 text-sm leading-relaxed text-bone-300">
				The canonical specification, schema, and fixtures are maintained with the protocol
				source. They are not republished on this site yet, and no example payload here is
				presented as a live fixture.
			</p>
			<p class="mt-4 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
				Endpoint reference only. A reachable endpoint does not prove a functional mining
				session; the pool status is the independent check.
			</p>
		</div>
	</section>
</section>
