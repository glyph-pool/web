<script lang="ts">
const steps = [
  {
    title: 'Create the web account',
    detail:
      'Username and password. The account owns rigs and reads the ledger; it is not a miner login.',
  },
  {
    title: 'Issue a Rig ID',
    detail:
      'Name the rig. The pool reveals the credential once and stores only its hash, prefix, owner, and revocation state.',
  },
  {
    title: 'Connect the miner',
    detail:
      'First run prompts for the Rig ID, or reads GLYPH_RIG_ID. The miner stores it with mode 0600 and never asks for the account password.',
  },
  {
    title: 'Observe or revoke',
    detail:
      'Online state, miner version, last share, and credit appear as reported. Rotating the ID invalidates the old credential immediately.',
  },
];
</script>

<div class="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
	<ol class="divide-y divide-line border-y border-line">
		{#each steps as step, index (step.title)}
			<li class="grid gap-3 py-5 sm:grid-cols-[auto_1fr] sm:gap-6">
				<span class="font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase">
					{String(index + 1).padStart(2, '0')}
				</span>
				<div>
					<h3 class="font-display text-lg tracking-[-0.01em] text-bone-100">{step.title}</h3>
					<p class="mt-2 text-sm leading-relaxed text-bone-500">{step.detail}</p>
				</div>
			</li>
		{/each}
	</ol>

	<aside class="pixel-frame h-fit bg-ink-900/40" aria-label="Credential boundary">
		<div class="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
			<p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">
				credential boundary
			</p>
			<span class="flex gap-1" aria-hidden="true">
				<span class="size-1.5 bg-bone-300"></span>
				<span class="size-1.5 bg-line-strong"></span>
				<span class="size-1.5 bg-line-strong"></span>
			</span>
		</div>

		<dl class="divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
			<div class="px-4 py-4">
				<dt class="text-bone-500 uppercase">web account</dt>
				<dd class="mt-2 text-bone-100">manages rigs · reads the ledger</dd>
				<dd class="mt-1 text-bone-500">HttpOnly cookie · no token in browser storage</dd>
			</div>
			<div class="px-4 py-4">
				<dt class="text-bone-500 uppercase">rig id</dt>
				<dd class="mt-2 text-bone-100">bearer credential · shown once</dd>
				<dd class="mt-1 text-bone-500">hashed at rest · rotate or revoke</dd>
			</div>
			<div class="px-4 py-4">
				<dt class="text-bone-500 uppercase">miner</dt>
				<dd class="mt-2 text-bone-100">stores the Rig ID only</dd>
				<dd class="mt-1 text-bone-500">mode 0600 · no account password</dd>
			</div>
		</dl>

		<div class="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3">
			<a
				href="/rigs"
				class="inline-flex min-h-11 items-center font-mono text-[10px] tracking-[0.16em] text-bone-100 uppercase underline decoration-line-strong underline-offset-4 transition-colors hover:text-bone-50"
			>
				rig console
			</a>
			<a
				href="/download"
				class="inline-flex min-h-11 items-center font-mono text-[10px] tracking-[0.16em] text-bone-500 uppercase transition-colors hover:text-bone-100"
			>
				miner distribution →
			</a>
		</div>
	</aside>
</div>
