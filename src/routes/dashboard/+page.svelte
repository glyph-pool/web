<script lang="ts">
import { goto } from '$app/navigation';
import { signOutOfPool } from '$lib/auth/sign-out';
import type { PageData } from './$types';

let { data }: { data: PageData } = $props();

let signOutError = $state<string | null>(null);
let signingOut = $state(false);

async function onSignOut(): Promise<void> {
  if (signingOut) return;
  signingOut = true;
  signOutError = null;
  try {
    const failure = await signOutOfPool();
    if (failure) {
      signOutError = failure;
      return;
    }
    await goto('/');
  } finally {
    signingOut = false;
  }
}
</script>

<svelte:head>
  <title>Dashboard — Glyph Pool</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
  <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
    <div>
      <div class="flex items-center gap-3">
        <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
        <p class="eyebrow">Dashboard</p>
      </div>
      <h1 class="mt-6 font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50">
        {data.username}
      </h1>
      <p class="mt-3 max-w-xl text-sm leading-relaxed text-bone-300">
        You are signed in to Glyph Pool. This session is backed by the pool API.
      </p>
    </div>

    <button
      type="button"
      onclick={onSignOut}
      disabled={signingOut}
      class="inline-flex h-10 shrink-0 items-center border border-line-strong px-5 font-mono text-[11px] tracking-[0.18em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {signingOut ? 'Signing out…' : 'Sign out'}
    </button>
  </div>

  {#if signOutError}
    <p
      role="alert"
      class="mt-6 max-w-xl border border-line-strong bg-ink-950 px-3 py-2 font-mono text-xs leading-relaxed text-bone-100"
    >
      {signOutError}
    </p>
  {/if}

  <div class="mt-12 grid gap-px bg-line md:grid-cols-2">
    <article class="bg-ink-950 p-6 sm:p-8">
      <p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">Session</p>
      <h2 class="mt-5 font-display text-xl tracking-[-0.02em] text-bone-50">Authenticated</h2>
      <p class="mt-3 text-sm leading-relaxed text-bone-300">
        The web holds an HttpOnly session cookie issued by the pool. No token is stored in browser
        storage.
      </p>
    </article>

    <article class="bg-ink-950 p-6 sm:p-8">
      <p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">Pool</p>
      <h2 class="mt-5 font-display text-xl tracking-[-0.02em] text-bone-50">Not connected</h2>
      <p class="mt-3 text-sm leading-relaxed text-bone-300">
        Miner sessions, assignments, shares, and payouts are not implemented in this slice. No
        hashrate, balance, or epoch data is shown until the pool reports it.
      </p>
    </article>
  </div>

  <div class="corner-frame mt-12 p-6 sm:p-8">
    <p class="eyebrow">Next steps</p>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed text-bone-300">
      Connect a miner from the terminal client with the same account to create a mining session.
      The web will show it here once the pool exposes that state.
    </p>
  </div>
</section>
