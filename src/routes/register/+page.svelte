<script lang="ts">
import { goto } from '$app/navigation';
import { PUBLIC_TURNSTILE_SITE_KEY } from '$env/static/public';
import { authClient } from '$lib/auth/client';
import {
  normalizeUsername,
  syntheticEmail,
  validatePassword,
  validateUsername,
} from '$lib/auth/credentials';
import { signInFailureMessage, signUpFailureMessage } from '$lib/auth/errors';
// biome-ignore lint/correctness/noUnusedImports: referenced by the template
import Turnstile from '$lib/components/Turnstile.svelte';

const turnstileSiteKey = PUBLIC_TURNSTILE_SITE_KEY;

let username = $state('');
let password = $state('');
let confirmPassword = $state('');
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

  const passwordProblem = validatePassword(password);
  if (passwordProblem) {
    error = passwordProblem;
    return;
  }

  if (password !== confirmPassword) {
    error = 'Passwords do not match.';
    return;
  }

  if (turnstileSiteKey && turnstileToken.length === 0) {
    error = 'Complete the verification challenge first.';
    return;
  }

  pending = true;
  try {
    const captchaHeaders =
      turnstileToken.length > 0 ? { headers: { 'x-captcha-response': turnstileToken } } : undefined;

    const signUp = await authClient.signUp.email({
      email: syntheticEmail(trimmedUsername),
      name: trimmedUsername,
      password,
      username: normalizeUsername(trimmedUsername),
      displayUsername: trimmedUsername,
      ...(captchaHeaders ? { fetchOptions: captchaHeaders } : {}),
    });
    if (signUp.error) {
      error = signUpFailureMessage(signUp.error);
      return;
    }

    if (turnstileSiteKey) {
      // A Turnstile token is single-use and was consumed by sign-up. The pool
      // creates the session during sign-up (`autoSignIn`), so confirm that
      // session instead of replaying the spent token on sign-in.
      const session = await authClient.getSession();
      if (session.error || !session.data) {
        error =
          'Account created, but the pool did not establish a session. Sign in with your new account.';
        return;
      }
    } else {
      const signIn = await authClient.signIn.username({
        username: normalizeUsername(trimmedUsername),
        password,
      });
      if (signIn.error) {
        error = `Account created, but sign in failed. ${signInFailureMessage(signIn.error)}`;
        return;
      }
    }

    await goto('/dashboard');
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
  <title>Create an account — Glyph Pool</title>
  <meta name="description" content="Create a Glyph Pool account with a username and password." />
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
  <div class="mx-auto grid w-full max-w-md gap-8">
    <div>
      <div class="flex items-center gap-3">
        <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
        <p class="eyebrow">Account</p>
      </div>
      <h1 class="mt-6 font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50">
        Create a pool account
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-bone-300">
        Pick a username and password. Accounts are username-first: no email address is required,
        and no mail is sent.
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
          minlength={3}
          maxlength={24}
          class="h-11 border border-line bg-ink-950 px-3 font-mono text-sm text-bone-50 placeholder:text-bone-500 focus:border-line-strong focus:outline-none"
          placeholder="miner_name"
        />
        <span class="font-mono text-[10px] tracking-[0.06em] text-bone-500">
          Letters, numbers, and underscores. 3–24 characters.
        </span>
      </label>

      <label class="flex flex-col gap-2">
        <span class="eyebrow">Password</span>
        <input
          name="password"
          type="password"
          bind:value={password}
          autocomplete="new-password"
          required
          minlength={12}
          maxlength={128}
          class="h-11 border border-line bg-ink-950 px-3 font-mono text-sm text-bone-50 placeholder:text-bone-500 focus:border-line-strong focus:outline-none"
          placeholder="At least 12 characters"
        />
      </label>

      <label class="flex flex-col gap-2">
        <span class="eyebrow">Confirm password</span>
        <input
          name="confirmPassword"
          type="password"
          bind:value={confirmPassword}
          autocomplete="new-password"
          required
          minlength={12}
          maxlength={128}
          class="h-11 border border-line bg-ink-950 px-3 font-mono text-sm text-bone-50 placeholder:text-bone-500 focus:border-line-strong focus:outline-none"
          placeholder="Repeat the password"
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
        {pending ? 'Creating account…' : 'Create account'}
      </button>

      <p class="text-center text-xs leading-relaxed text-bone-500">
        Already have an account?
        <a href="/login" class="text-bone-100 underline decoration-line-strong underline-offset-4 hover:text-bone-50">
          Sign in
        </a>
      </p>
    </form>

    <p class="font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
      The account's required email field is derived as
      <span class="text-bone-300">&lt;username&gt;@id.glyph-pool.invalid</span>. The
      <span class="text-bone-300">.invalid</span> domain never receives mail; password recovery is
      an administrative action.
    </p>
  </div>
</section>
