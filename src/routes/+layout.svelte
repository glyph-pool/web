<script lang="ts">
import { goto } from '$app/navigation';
import { authClient } from '$lib/auth/client';
import { signOutOfPool } from '$lib/auth/sign-out';
import '../app.css';

let { children } = $props();

const session = authClient.useSession();

let signingOut = $state(false);
let signOutError = $state<string | null>(null);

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

<a
  href="#main"
  class="sr-only rounded-none border border-line bg-ink-900 px-4 py-2 font-mono text-xs text-bone-50 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
>
  Skip to content
</a>

<header class="border-b border-line">
  <div class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
    <a href="/" class="flex items-center gap-3" aria-label="Glyph Pool home">
      <img
        src="/brand/glyph-on-dark.png"
        alt=""
        width="28"
        height="28"
        class="size-7"
        decoding="async"
      />
      <span class="font-display text-sm font-medium tracking-[0.12em] text-bone-50">
        GLYPH POOL
      </span>
    </a>

    <div class="flex items-center gap-6">
      <nav aria-label="Primary" class="hidden items-center gap-6 sm:flex">
        <a
          href="https://github.com/glyph-pool"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">github</a
        >
        <a
          href="https://github.com/glyph-pool/protocol"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">protocol</a
        >
        <a
          href="https://github.com/glyph-pool/pool"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">pool</a
        >
      </nav>

      <nav aria-label="Account" class="flex items-center gap-4 sm:gap-5">
        {#if $session.isPending}
          <span class="eyebrow" aria-live="polite">checking session…</span>
        {:else if $session.data?.user}
          <a
            href="/dashboard"
            class="eyebrow transition-colors hover:text-bone-100">dashboard</a
          >
          <button
            type="button"
            onclick={onSignOut}
            disabled={signingOut}
            class="eyebrow transition-colors hover:text-bone-100 disabled:opacity-60"
          >
            {signingOut ? 'signing out…' : 'sign out'}
          </button>
        {:else}
          <a href="/login" class="eyebrow transition-colors hover:text-bone-100">sign in</a>
          <a
            href="/register"
            class="inline-flex h-9 items-center border border-line-strong px-4 font-mono text-[10px] tracking-[0.18em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50"
            >register</a
          >
        {/if}
      </nav>

      <span class="hidden items-center gap-2 md:inline-flex">
        <span class="size-1.5 rounded-full bg-bone-300" aria-hidden="true"></span>
        <span class="eyebrow">scaffold</span>
      </span>
    </div>
  </div>
  {#if signOutError}
    <div class="border-t border-line bg-ink-900">
      <p
        role="alert"
        class="mx-auto w-full max-w-6xl px-5 py-2 font-mono text-xs text-bone-100 sm:px-8"
      >
        {signOutError}
      </p>
    </div>
  {/if}
</header>

<main id="main" class="flex-1">
  {@render children()}
</main>

<footer class="border-t border-line">
  <div
    class="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] md:items-end"
  >
    <div class="max-w-sm">
      <div class="flex items-center gap-3">
        <img
          src="/brand/glyph-on-dark.png"
          alt=""
          width="24"
          height="24"
          class="size-6"
          decoding="async"
        />
        <span class="font-display text-sm font-medium tracking-[0.12em] text-bone-50">
          GLYPH POOL
        </span>
      </div>
      <p class="mt-4 text-sm leading-relaxed text-bone-500">
        Community infrastructure for Qubic L1. Miners, scoring, and settlement in one pool.
      </p>
    </div>

    <div class="flex flex-col gap-3 md:items-end">
      <nav aria-label="Repositories" class="flex flex-wrap gap-x-6 gap-y-2">
        <a
          href="https://github.com/glyph-pool/miner"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">miner</a
        >
        <a
          href="https://github.com/glyph-pool/scorer"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">scorer</a
        >
        <a
          href="https://github.com/glyph-pool/web"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">web</a
        >
        <a
          href="https://github.com/glyph-pool/infra"
          class="eyebrow transition-colors hover:text-bone-100"
          target="_blank"
          rel="noreferrer">infra</a
        >
      </nav>
      <p class="font-mono text-[11px] tracking-[0.08em] text-bone-500">
        Apache-2.0 · pool.glyphq.org
      </p>
    </div>
  </div>
</footer>
