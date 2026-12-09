<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { PUBLIC_TURNSTILE_SITE_KEY } from '$env/static/public';
import { authClient } from '$lib/auth/client';
import { normalizeUsername, safeRedirectPath, validateUsername } from '$lib/auth/credentials';
import { signInFailureMessage } from '$lib/auth/errors';
// biome-ignore lint/correctness/noUnusedImports: referenced by the template
import Turnstile from '$lib/components/Turnstile.svelte';

const turnstileSiteKey = PUBLIC_TURNSTILE_SITE_KEY;

let username = $state('');
let password = $state('');
let turnstileToken = $state('');
let turnstileWidget = $state<{ reset: () => void }>();
let error = $state<string | null>(null);
let pending = $state(false);

async function onSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (pending) return;
  error = null;

  const trimmedUsername = username.trim();
  const usernameProblem = validateUsername(trimmedUsername);
  if (usernameProblem) {
    error = usernameProblem;
    return;
  }
  if (password.length === 0) {
    error = 'Enter your password.';
    return;
  }

  if (turnstileSiteKey && turnstileToken.length === 0) {
    error = 'Complete the verification challenge first.';
    return;
  }

  pending = true;
  try {
    const result = await authClient.signIn.username({
      username: normalizeUsername(trimmedUsername),
      password,
      ...(turnstileToken.length > 0
        ? { fetchOptions: { headers: { 'x-captcha-response': turnstileToken } } }
        : {}),
    });
    if (result.error) {
      error = signInFailureMessage(result.error);
      return;
    }

    await goto(safeRedirectPath(page.url.searchParams.get('redirectTo')));
  } catch {
    error = 'Could not reach the pool API. Check your connection and try again.';
  } finally {
    pending = false;
    if (turnstileSiteKey) {
      turnstileToken = '';
      turnstileWidget?.reset();
    }
  }
}
</script>

<svelte:head>
  <title>Sign in — Glyph Pool</title>
  <meta name="description" content="Sign in to Glyph Pool with your username and password." />
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
  <div class="mx-auto grid w-full max-w-md gap-8">
    <div>
      <div class="flex items-center gap-3">
        <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
        <p class="eyebrow">Account</p>
      </div>
      <h1 class="mt-6 font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50">
        Sign in
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-bone-300">
        Use the username and password for your Glyph Pool account.
      </p>
    </div>

    <form
      class="corner-frame flex flex-col gap-6 bg-ink-900/40 p-6 sm:p-8"
      onsubmit={onSubmit}
      novalidate
    >
      <label class="flex flex-col gap-2">
        <span class="eyebrow">Username</span>
        <input
          name="username"
          type="text"
          bind:value={username}
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          required
          class="h-11 border border-line bg-ink-950 px-3 font-mono text-sm text-bone-50 placeholder:text-bone-500 focus:border-line-strong focus:outline-none"
          placeholder="miner_name"
        />
      </label>

      <label class="flex flex-col gap-2">
        <span class="eyebrow">Password</span>
        <input
          name="password"
          type="password"
          bind:value={password}
          autocomplete="current-password"
          required
          class="h-11 border border-line bg-ink-950 px-3 font-mono text-sm text-bone-50 placeholder:text-bone-500 focus:border-line-strong focus:outline-none"
          placeholder="Your password"
        />
      </label>

      {#if turnstileSiteKey}
        <div class="flex flex-col gap-2">
          <span class="eyebrow">Verification</span>
          <Turnstile
            bind:this={turnstileWidget}
            siteKey={turnstileSiteKey}
            onToken={(token) => (turnstileToken = token)}
            onExpire={() => (turnstileToken = '')}
            onError={(message) => (error = message)}
          />
        </div>
      {/if}

      {#if error}
        <p
          role="alert"
          class="border border-line-strong bg-ink-950 px-3 py-2 font-mono text-xs leading-relaxed text-bone-100"
        >
          {error}
        </p>
      {/if}

      <button
        type="submit"
        disabled={pending}
        class="inline-flex h-11 items-center justify-center border border-bone-50 bg-bone-50 px-6 font-mono text-[11px] font-medium tracking-[0.18em] text-ink-950 uppercase transition-colors hover:bg-bone-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>

      <p class="text-center text-xs leading-relaxed text-bone-500">
        No account yet?
        <a href="/register" class="text-bone-100 underline decoration-line-strong underline-offset-4 hover:text-bone-50">
          Create one
        </a>
      </p>
    </form>
  </div>
</section>
