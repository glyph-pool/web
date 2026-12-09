<script lang="ts">
import { ArrowRightLinearIcon } from '@solar-icons/svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
import { Badge } from '$lib/components/ui/badge/index.js';
import { Button } from '$lib/components/ui/button/index.js';

const targets = [
  { platform: 'linux-x64', detail: 'Linux x86_64 · glibc', note: 'First verified build target' },
  { platform: 'linux-arm64', detail: 'Linux aarch64 · glibc', note: 'Native build target' },
  { platform: 'darwin-arm64', detail: 'macOS Apple silicon', note: 'Native build target' },
];

const channels = [
  { channel: 'stable', source: 'Latest non-prerelease', tag: 'v0.1.0', use: 'Default' },
  { channel: 'beta', source: 'Rolling beta release', tag: 'v0.1.0-beta.1', use: 'Opt-in' },
  {
    channel: 'nightly',
    source: 'Rolling nightly release',
    tag: 'v0.1.0-nightly.<date>',
    use: 'Opt-in',
  },
];

const requirements = [
  'A terminal of at least 80 columns by 24 rows.',
  'The native scorer library ships with the miner; set GLYPH_SCORER_LIB only to override it.',
  'Network access to the pool API and the GPP/1 WebSocket endpoint.',
  'Bun 1.4.0 or newer for source runs; compiled builds bundle the runtime.',
  'Linux x64 or arm64 with glibc, or macOS arm64.',
  'No root access is required or requested by the installer.',
];
</script>

<svelte:head>
	<title>Miner download: Glyph Pool</title>
	<meta
		name="description"
		content="Glyph miner distribution state: the 0.1.0 build, installer contract, platform targets, and Rig ID connection flow. No build is published yet."
	/>
	<meta property="og:title" content="Miner download: Glyph Pool" />
	<meta
		property="og:description"
		content="The 0.1.0 miner build, installer contract, and platform targets. No build is published yet."
	/>
	<meta property="og:type" content="article" />
</svelte:head>

<div class="wrap py-12 sm:py-16">
	<PageHeader
		title="No miner build is published yet."
		description="Version 0.1.0 is the first distributable target. No release tag, binary, checksum manifest, or hosted installer has been published, so this page links to none of them."
	>
		<Badge variant="outline">Awaiting first tag</Badge>
	</PageHeader>

	<section class="mt-12 border-b border-border pb-14" aria-labelledby="release-state">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-4">
				<h2 id="release-state" class="text-2xl font-medium tracking-[-0.03em] text-ink">
					Release state
				</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					The release workflow and installer contract exist in the miner source. They have not
					produced a public build. Nothing on this page is a working download link.
				</p>
			</div>

			<dl class="border-t border-ink lg:col-span-7 lg:col-start-6">
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-4">
					<dt class="text-[13px] text-muted-foreground">Target version</dt>
					<dd class="font-mono text-[13px] text-ink">0.1.0</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-4">
					<dt class="text-[13px] text-muted-foreground">Artifacts</dt>
					<dd class="text-[13px] text-ink">None</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-4">
					<dt class="text-[13px] text-muted-foreground">Checksum manifest</dt>
					<dd class="text-[13px] text-ink">None</dd>
				</div>
				<div class="flex items-baseline justify-between gap-6 border-b border-border py-4">
					<dt class="text-[13px] text-muted-foreground">Release state</dt>
					<dd class="text-[13px] text-ink">Awaiting first tag</dd>
				</div>
			</dl>
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="targets">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-4">
				<h2 id="targets" class="text-2xl font-medium tracking-[-0.03em] text-ink">Platform targets</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					The first release ships three targets. Each artifact is checked against a SHA-256
					manifest before the installer writes anything.
				</p>
			</div>

			<div class="min-w-0 lg:col-span-7 lg:col-start-6">
				<div class="border-t border-ink">
					{#each targets as target (target.platform)}
						<article class="grid gap-2 border-b border-border py-5 sm:grid-cols-[9rem_1fr_auto] sm:items-baseline sm:gap-6">
							<h3 class="font-mono text-[13px] text-ink">{target.platform}</h3>
							<p class="text-[13px] text-muted-foreground">{target.detail}</p>
							<p class="text-[12px] text-faint sm:text-right">{target.note}</p>
						</article>
					{/each}
				</div>

				<h3 class="mt-10 text-lg font-medium tracking-[-0.015em] text-ink">
					Runtime requirements
				</h3>
				<ul class="mt-4 grid gap-2">
					{#each requirements as item (item)}
						<li class="flex gap-3 text-[14px] leading-relaxed text-muted-foreground">
							<span class="mt-2 size-1 shrink-0 rounded-full bg-line-strong" aria-hidden="true"></span>
							{item}
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="installer">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-4">
				<h2 id="installer" class="text-2xl font-medium tracking-[-0.03em] text-ink">
					Installer contract
				</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					This is the installer interface that ships with the first release, taken from the miner
					source. It is not runnable from this site today.
				</p>
			</div>

			<div class="min-w-0 lg:col-span-7 lg:col-start-6">
				<div class="rounded-lg border border-border bg-ink p-5 text-paper">
					<p class="font-mono text-[11px] text-paper/45">Install commands</p>
					<pre class="mt-4 overflow-x-auto font-mono text-[12px] leading-7 text-paper/85"><code>sh install.sh
sh install.sh --channel beta
sh install.sh --version 0.1.0
sh install.sh --prefix /opt/glyph/bin
sh install.sh --dry-run</code></pre>
				</div>

				<ul class="mt-8 grid gap-3">
					<li class="border-t border-border pt-3 text-[14px] leading-relaxed text-muted-foreground">
						Detect Linux x64 or arm64 and macOS arm64, and reject unsupported platforms.
					</li>
					<li class="border-t border-border pt-3 text-[14px] leading-relaxed text-muted-foreground">
						Download the binary and SHA-256 manifest before installing anything.
					</li>
					<li class="border-t border-border pt-3 text-[14px] leading-relaxed text-muted-foreground">
						Install to <span class="font-mono text-[13px] text-ink">{'${PREFIX:-$HOME/.local/bin}/glyph-miner'}</span>
						with mode 0755.
					</li>
					<li class="border-t border-border pt-3 text-[14px] leading-relaxed text-muted-foreground">
						Never call sudo implicitly. Stop if the prefix is not writable.
					</li>
					<li class="border-t border-border pt-3 text-[14px] leading-relaxed text-muted-foreground">
						Replace atomically and preserve config and the stored Rig ID.
					</li>
					<li class="border-t border-b border-border py-3 text-[14px] leading-relaxed text-muted-foreground">
						--dry-run resolves the platform and URLs without network or writes.
					</li>
				</ul>
			</div>
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="channels">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-4">
				<h2 id="channels" class="text-2xl font-medium tracking-[-0.03em] text-ink">
					Channels and updates
				</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					Startup checks are notify-only by default. Nothing installs without an explicit update
					command.
				</p>
			</div>

			<div class="min-w-0 lg:col-span-7 lg:col-start-6">
				<div class="overflow-x-auto border-t border-ink">
					<table class="w-full min-w-[34rem] border-collapse text-left">
						<caption class="sr-only">Miner release channels and tag shapes</caption>
						<thead>
							<tr class="border-b border-border text-xs text-muted-foreground">
								<th scope="col" class="py-3 pr-4 font-medium">Channel</th>
								<th scope="col" class="py-3 pr-4 font-medium">Source</th>
								<th scope="col" class="py-3 pr-4 font-medium">Tag shape</th>
								<th scope="col" class="py-3 text-right font-medium">Use</th>
							</tr>
						</thead>
						<tbody>
							{#each channels as row (row.channel)}
								<tr class="border-b border-border">
									<th scope="row" class="py-3 pr-4 text-left font-mono text-[13px] font-normal text-ink">
										{row.channel}
									</th>
									<td class="py-3 pr-4 text-[13px] text-muted-foreground">{row.source}</td>
									<td class="py-3 pr-4 font-mono text-[12px] text-ink-soft">{row.tag}</td>
									<td class="py-3 text-right text-[13px] text-muted-foreground">{row.use}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<div class="mt-8 grid gap-6 sm:grid-cols-2">
					<div class="border-t border-border pt-4">
						<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Explicit updates</h3>
						<pre class="mt-3 overflow-x-auto font-mono text-[12px] leading-6 text-ink-soft"><code>glyph-miner update --check
glyph-miner update
glyph-miner update --channel beta</code></pre>
						<p class="mt-3 text-[13px] leading-relaxed text-muted-foreground">
							A checksum or download failure leaves the installed binary untouched.
						</p>
					</div>
					<div class="border-t border-border pt-4">
						<h3 class="text-lg font-medium tracking-[-0.015em] text-ink">Pinned rollback</h3>
						<pre class="mt-3 overflow-x-auto font-mono text-[12px] leading-6 text-ink-soft"><code>sh install.sh --version 0.1.0</code></pre>
						<p class="mt-3 text-[13px] leading-relaxed text-muted-foreground">
							Reinstalling a pinned version is the supported rollback.
						</p>
					</div>
				</div>
			</div>
		</div>
	</section>

	<section class="border-b border-border py-14" aria-labelledby="first-run">
		<div class="grid gap-8 lg:grid-cols-12 lg:gap-8">
			<div class="min-w-0 lg:col-span-4">
				<h2 id="first-run" class="text-2xl font-medium tracking-[-0.03em] text-ink">First run</h2>
				<p class="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
					The miner holds one credential. No username, password, or account session is entered
					into it.
				</p>
			</div>

			<div class="min-w-0 lg:col-span-7 lg:col-start-6">
				<div class="rounded-lg border border-border bg-card p-5">
					<pre class="overflow-x-auto font-mono text-[12px] leading-7 text-ink-soft"><code>glyph-miner

GLYPH_RIG_ID='gpr_…' glyph-miner</code></pre>
				</div>

				<ol class="mt-8 border-t border-border">
					<li class="border-b border-border py-4 text-[14px] leading-relaxed text-muted-foreground">
						Create a rig in the dashboard and copy the one-time Rig ID.
					</li>
					<li class="border-b border-border py-4 text-[14px] leading-relaxed text-muted-foreground">
						Start the miner and paste the ID, or pass it through GLYPH_RIG_ID.
					</li>
					<li class="border-b border-border py-4 text-[14px] leading-relaxed text-muted-foreground">
						The credential is stored in
						<span class="font-mono text-[13px] text-ink">~/.config/glyph-pool/credentials</span>
						with mode 0600.
					</li>
					<li class="border-b border-border py-4 text-[14px] leading-relaxed text-muted-foreground">
						Settings shows the masked ID, install path, channel, and update state. Rotate or
						revoke from the rig console.
					</li>
				</ol>

				<div class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
					<Button href="/rigs">Open rig console</Button>
					<a href="/protocol" class="link-quiet text-sm font-medium text-ink">Read the protocol</a>
				</div>
			</div>
		</div>
	</section>

	<div class="flex flex-wrap items-center justify-between gap-6 pt-8">
		<p class="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
			Create the account before the first build lands. The install path opens when a verified
			release is published; no checksum, download URL, or release date is invented here.
		</p>
		<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
			<Button href="/register">
				Create account
				<ArrowRightLinearIcon size={15} />
			</Button>
			<a href="/login" class="link-quiet text-sm font-medium text-ink">Sign in</a>
		</div>
	</div>
</div>
