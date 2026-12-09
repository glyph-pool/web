<script lang="ts">
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';

const targets = [
  {
    platform: 'linux-x64',
    detail: 'Linux x86_64 · glibc',
    note: 'First verified build target.',
  },
  {
    platform: 'linux-arm64',
    detail: 'Linux aarch64 · glibc',
    note: 'Native build target.',
  },
  {
    platform: 'darwin-arm64',
    detail: 'macOS Apple silicon',
    note: 'Native build target.',
  },
];

const channels = [
  {
    channel: 'stable',
    source: 'latest non-prerelease',
    tag: 'v0.1.0',
    use: 'default',
  },
  {
    channel: 'beta',
    source: 'rolling beta release',
    tag: 'v0.1.0-beta.1',
    use: 'opt-in',
  },
  {
    channel: 'nightly',
    source: 'rolling nightly release',
    tag: 'v0.1.0-nightly.<date>',
    use: 'opt-in',
  },
];
</script>

<svelte:head>
	<title>Download — Glyph Pool</title>
	<meta
		name="description"
		content="Glyph miner distribution state: the 0.1.0 build, installer contract, platform targets, and Rig ID connection flow. No build is published yet."
	/>
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
	<PageHeader
		eyebrow="Miner distribution"
		title="No miner build is published yet."
		description="Version 0.1.0 is the first distributable target. No release tag, binary, checksum manifest, or hosted installer has been published, so this page links to none of them."
	>
		<Badge variant="outline">awaiting release</Badge>
	</PageHeader>

	<section class="mt-8" aria-labelledby="release-state">
		<div class="pixel-frame bg-ink-950">
			<div class="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
				<h2
					id="release-state"
					class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase"
				>
					release console / stable
				</h2>
				<span class="flex gap-1" aria-hidden="true">
					<span class="size-1.5 bg-line-strong"></span>
					<span class="size-1.5 bg-line-strong"></span>
					<span class="size-1.5 bg-line-strong"></span>
				</span>
			</div>

			<dl
				class="grid gap-px border-b border-line bg-line font-mono text-[11px] tracking-[0.06em] sm:grid-cols-2 lg:grid-cols-4"
			>
				<div class="bg-ink-950 px-4 py-4">
					<dt class="text-bone-500 uppercase">target version</dt>
					<dd class="mt-2 text-bone-100">0.1.0</dd>
				</div>
				<div class="bg-ink-950 px-4 py-4">
					<dt class="text-bone-500 uppercase">artifacts</dt>
					<dd class="mt-2 text-bone-500">none</dd>
				</div>
				<div class="bg-ink-950 px-4 py-4">
					<dt class="text-bone-500 uppercase">checksum manifest</dt>
					<dd class="mt-2 text-bone-500">none</dd>
				</div>
				<div class="bg-ink-950 px-4 py-4">
					<dt class="text-bone-500 uppercase">release state</dt>
					<dd class="mt-2 text-bone-500">awaiting first tag</dd>
				</div>
			</dl>

			<p class="px-4 py-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
				The release workflow and installer contract exist in the miner source. They have not
				produced a public build. Nothing on this page is a working download link.
			</p>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="targets">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="targets" class="eyebrow">Platform targets</h2>
		</div>

		<div class="mt-4 grid gap-px border border-line bg-line md:grid-cols-3">
			{#each targets as target (target.platform)}
				<article class="bg-ink-950 p-5">
					<div class="flex items-center justify-between gap-3">
						<p class="font-mono text-[11px] tracking-[0.08em] text-bone-100">
							{target.platform}
						</p>
						<span class="size-1.5 bg-line-strong" aria-hidden="true"></span>
					</div>
					<p class="mt-3 font-mono text-[10px] tracking-[0.06em] text-bone-500">
						{target.detail}
					</p>
					<p class="mt-4 text-xs leading-relaxed text-bone-500">{target.note}</p>
					<p class="mt-5 font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase">
						no artifact
					</p>
				</article>
			{/each}
		</div>

		<div class="mt-4 border border-line p-5 sm:p-6">
			<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Runtime requirements</h3>
			<ul class="mt-4 grid gap-2 text-sm leading-relaxed text-bone-300 sm:grid-cols-2">
				<li>A terminal of at least 80 columns × 24 rows.</li>
				<li><span class="font-mono text-bone-100">glyph-scorer</span> on PATH or set via <span class="font-mono text-bone-100">GLYPH_SCORER_PATH</span>.</li>
				<li>Network access to the pool API and the GPP/1 WebSocket endpoint.</li>
				<li>Bun ≥ 1.4.0 for source runs; compiled builds bundle the runtime.</li>
				<li>Linux x64/arm64 with glibc, or macOS arm64.</li>
				<li>No root access is required or requested by the installer.</li>
			</ul>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="installer">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="installer" class="eyebrow">Installer contract</h2>
		</div>

		<p class="mt-4 max-w-2xl text-sm leading-relaxed text-bone-300">
			This is the installer interface that ships with the first release, taken from the miner
			source. It is not runnable from this site today.
		</p>

		<div class="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-start">
			<div class="border border-line bg-ink-950">
				<div class="border-b border-line px-4 py-3">
					<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
						sh install.sh
					</p>
				</div>
				<pre
					class="overflow-x-auto p-4 font-mono text-[11px] leading-6 text-bone-300"><code>sh install.sh
sh install.sh --channel beta
sh install.sh --version 0.1.0
sh install.sh --prefix /opt/glyph/bin
sh install.sh --dry-run</code></pre>
			</div>

			<div class="border border-line p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">What it will do</h3>
				<ul class="mt-4 space-y-2 text-sm leading-relaxed text-bone-300">
					<li>Detect Linux x64/arm64 or macOS arm64 and reject unsupported platforms.</li>
					<li>Download the binary and SHA-256 manifest before installing anything.</li>
					<li>
						Install to
						<span class="font-mono text-bone-100"
							>{'${PREFIX:-$HOME/.local/bin}/glyph-miner'}</span
						>
						with mode 0755.
					</li>
					<li>Never call sudo implicitly; stop if the prefix is not writable.</li>
					<li>Replace atomically and preserve config and the stored Rig ID.</li>
					<li><span class="font-mono text-bone-100">--dry-run</span> resolves the platform and URLs without network or writes.</li>
				</ul>
			</div>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="channels">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="channels" class="eyebrow">Channels and updates</h2>
		</div>

		<div class="mt-4 overflow-x-auto border border-line">
			<table class="w-full min-w-[36rem] border-collapse font-mono text-[11px] tracking-[0.04em]">
				<caption class="sr-only">Miner release channels and tag shapes</caption>
				<thead>
					<tr class="border-b border-line-strong text-left text-bone-500 uppercase">
						<th scope="col" class="px-4 py-3 font-normal">channel</th>
						<th scope="col" class="px-4 py-3 font-normal">source</th>
						<th scope="col" class="px-4 py-3 font-normal">tag shape</th>
						<th scope="col" class="px-4 py-3 text-right font-normal">use</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-line">
					{#each channels as row (row.channel)}
						<tr class="text-bone-300">
							<th scope="row" class="px-4 py-3 text-left font-normal text-bone-100">
								{row.channel}
							</th>
							<td class="px-4 py-3">{row.source}</td>
							<td class="px-4 py-3">{row.tag}</td>
							<td class="px-4 py-3 text-right">{row.use}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="mt-4 grid gap-4 md:grid-cols-2">
			<div class="border border-line p-5">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Explicit updates</h3>
				<pre
					class="mt-3 overflow-x-auto font-mono text-[11px] leading-6 text-bone-300"><code>glyph-miner update --check
glyph-miner update
glyph-miner update --channel beta</code></pre>
				<p class="mt-3 text-sm leading-relaxed text-bone-500">
					Startup checks are notify-only by default. Nothing installs without an explicit
					update command.
				</p>
			</div>
			<div class="border border-line p-5">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">Pinned rollback</h3>
				<pre
					class="mt-3 overflow-x-auto font-mono text-[11px] leading-6 text-bone-300"><code>sh install.sh --version 0.1.0</code></pre>
				<p class="mt-3 text-sm leading-relaxed text-bone-500">
					Reinstalling a pinned version is the supported rollback. A checksum or download
					failure leaves the installed binary untouched.
				</p>
			</div>
		</div>
	</section>

	<section class="mt-12" aria-labelledby="first-run">
		<div class="flex items-center gap-3">
			<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
			<h2 id="first-run" class="eyebrow">First run</h2>
		</div>

		<div class="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
			<div class="border border-line bg-ink-950 p-5">
				<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
					after the binary is installed
				</p>
				<pre
					class="mt-4 overflow-x-auto font-mono text-[11px] leading-6 text-bone-300"><code>glyph-miner
# paste the Rig ID at the hidden prompt

GLYPH_RIG_ID='gpr_…' glyph-miner</code></pre>
			</div>

			<div class="border border-line p-5 sm:p-6">
				<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">
					The miner holds one credential
				</h3>
				<ol class="mt-4 space-y-3 text-sm leading-relaxed text-bone-300">
					<li>Create a rig in the dashboard and copy the one-time Rig ID.</li>
					<li>Start the miner and paste the ID, or pass it through GLYPH_RIG_ID.</li>
					<li>
						The credential is stored in <span class="font-mono text-bone-100"
							>~/.config/glyph-pool/credentials</span
						>
						with mode 0600.
					</li>
					<li>No username, password, or account session is entered into the miner.</li>
					<li>
						Settings shows the masked ID, install path, channel, and update state; rotate or
						revoke from the rig console.
					</li>
				</ol>
				<div class="mt-5 flex flex-wrap gap-3">
					<Button href="/rigs" variant="outline" size="sm">Open rig console</Button>
					<Button href="/protocol" variant="ghost" size="sm">Read the protocol</Button>
				</div>
			</div>
		</div>
	</section>

	<section class="mt-12 border border-line bg-ink-900/40 p-6 sm:p-8">
		<div class="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
			<div>
				<p class="eyebrow">Account</p>
				<h2 class="mt-3 font-display text-2xl leading-tight tracking-[-0.03em] text-bone-50">
					Create the account before the first build lands.
				</h2>
				<p class="mt-3 max-w-2xl text-sm leading-relaxed text-bone-300">
					The account owns rigs and reads the ledger. The install path opens when a verified
					release is published; no checksum, download URL, or release date is invented here.
				</p>
			</div>
			<div class="flex flex-wrap gap-3">
				<Button href="/register">Create account</Button>
				<Button href="/login" variant="outline">Sign in</Button>
			</div>
		</div>
	</section>
</section>
